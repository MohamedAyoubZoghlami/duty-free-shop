# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Duty-free product reservation platform for Airport Tunis-Carthage (TUN). Travelers browse, wishlist, and reserve products before departure; admins manage inventory, analytics, and user accounts; staff handle in-airport pickup via QR scan. No payment processing — reservations only.

## Development Commands

### Backend (Express API — `backend/`)
```bash
cd backend
npm run dev      # Start with nodemon (auto-reload) on port 5000
npm start        # Start without auto-reload
```

### Frontend (React + Vite — `frontend/`)
```bash
cd frontend
npm run dev      # Dev server on http://localhost:3000 (proxies /api → localhost:5000)
npm run build    # Production build → frontend/dist/
npm run preview  # Preview production build
```

### Database Setup
```bash
mysql -u root -p < database/schema.sql          # Initialize all 15 tables
mysql -u root -p < database/seed.sql            # Basic seed data
mysql -u root -p < database/seed_rich.sql       # Rich seed data with products/categories
mysql -u root -p < database/seed-images.sql     # Product image URLs
mysql -u root -p < database/migrate_flight_fields.sql  # Run if upgrading from older schema
```

### Create First Admin User
```bash
cd backend
node scripts/create-admin.js
# Default credentials: admin@dutyfree-tunis.com / Admin123!
```

### Other Utility Scripts (`backend/scripts/`)
```bash
node scripts/migrate.js              # Run pending DB migrations
node scripts/seed-rich.js            # Re-seed product catalog from rich data
node scripts/seed-images.js          # (Re)apply product image URLs
node scripts/fix-product-images.js   # Repair broken/missing product images
node scripts/fix-products-full.js    # Bulk product data repair
node scripts/fix-images-verified.js  # Verify image URLs resolve
node scripts/fix-dev-passwords.js    # Reset dev user passwords
node scripts/merge-wine-alcool.js    # One-off category consolidation
```

## Environment Setup

Copy `backend/.env.example` to `backend/.env` and fill in:
- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (default: `duty_free_db`), `DB_PORT`
- `JWT_SECRET`, `JWT_REFRESH_SECRET` — secrets for token signing
- `PORT=5000`, `CORS_ORIGIN=http://localhost:3000`
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS` — SMTP for notifications (optional, falls back gracefully)
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` — for web push notifications (optional)
- `NODE_ENV` — set to `production` in prod (enforces strict JWT secret validation)

## Architecture

**Monorepo** with two independently-runnable services:

### Backend (MVC pattern)
- `server.js` → Express app bootstrap; helmet + compression + morgan (dev only) + global `/api` rate limiter; `app.set('trust proxy', 1)` for reverse-proxy deployments
- `config/database.js` → MySQL2 connection pool
- `config/index.js` → Centralized config: port, JWT secrets/lifetimes (`15m` access / `30d` refresh), CORS, SMTP, airport (`TUN`), reservation business rules (`minHoursBeforeFlight=2`, `expiryHours=48`, `maxAmount=5000`), `taxRate=0.19`
- `models/` → Raw SQL via mysql2 — no ORM. One file per entity: `User`, `Product`, `Category`, `Reservation`
- `controllers/` → 9 controllers: `auth`, `user`, `product`, `category`, `reservation`, `review`, `dashboard`, `adminReport`, `adminProductImport`
- `routes/` → 12 route files wired in `server.js` (`auth`, `users`, `products`, `categories`, `reservations`, `reviews`, `staff`, `dashboard`, `adminUser`, `adminProduct`, `adminReport`, `adminReservation`)
- `middlewares/auth.js` → `authenticate` (Bearer JWT → `req.user`), `requireRole(...roles)`, `requireAdmin`, `verifyRefreshToken`. `allowQueryToken` lives in `routes/reservationRoutes.js` for QR/receipt links
- `middlewares/validate.js` → express-validator wrapper
- `middlewares/auditLog.js` → Logs admin actions to `audit_log` table (singular)
- `middlewares/rateLimiter.js` → Per-route rate limiting (in-memory, `express-rate-limit`)
- `services/emailService.js` → Nodemailer transporter; sends confirmation/status-update emails
- `services/cronService.js` → node-cron; auto-expires reservations past flight departure
- `utils/errors.js` → `AppError` class + `handleError` global error middleware
- `utils/tokenUtils.js` → JWT sign/verify helpers

Health endpoints: `GET /api/health` (liveness) and `GET /api/health/db` (DB ping).

### Frontend (React SPA)
- `src/App.jsx` → Router with lazy-loaded routes; redirects based on role
- `src/context/AuthContext.jsx` → Auth state, JWT storage, role detection (traveler/admin/staff)
- `src/context/LanguageContext.jsx` → EN/FR/AR i18n; strings in `src/translations.js`
- `src/context/CurrencyContext.jsx` → Currency display (TND/EUR/USD)
- `src/context/WishlistContext.jsx` → Wishlist state (currently client-side; no backing table in `schema.sql`)
- `src/hooks/` → `useCart` (localStorage cart), `useDebounce`, `useTranslation`, `useWishlist`
- `src/services/api.js` → Axios instance; auto-attaches Bearer token; all HTTP calls go here
- `src/pages/` → 18 user-facing pages (Home, Products, ProductDetail, Cart, Checkout, ReservationHistory, QrConfirmation, Wishlist, Profile, Login, Register, ForgotPassword, ResetPassword, Staff, About, Contact, Privacy, Terms)
- `src/pages/admin/` → 7 admin pages: `Dashboard`, `Products`, `Categories`, `Reservations`, `Users`, `LowStock`, `SalesReport`
- `src/components/` → 8 shared components (`AdminLayout`, `CurrencySelector`, `ErrorBoundary`, `Footer`, `Layout`, `Navbar`, `SearchAutocomplete`, `StarRating`) + `ui/` primitives

### Database Schema (MySQL — 11 tables in `database/schema.sql`)
| Table | Purpose |
|---|---|
| `users` | Travelers, admins, staff — `role` column distinguishes them |
| `categories` | Product categories |
| `products` | Product catalog with stock, images, pricing |
| `product_reviews` | Star ratings + text reviews |
| `pickup_points` | In-airport pickup counter locations |
| `duty_free_limits` | Per-destination duty-free quotas (alcohol, tobacco, etc.) |
| `reservations` | Reservation header (user, flight info, status, total) |
| `reservation_items` | Line items per reservation |
| `audit_log` | Admin action trail for compliance (singular) |
| `email_notifications` | Outbound email delivery log |

**Wishlist** is intentionally client-side only — stored in `localStorage` per user (`df_wishlist_<userId>`). No DB table.

## Key Conventions

- All API routes prefixed `/api/` (e.g., `/api/auth/login`, `/api/products`)
- Protected routes require `Authorization: Bearer <token>`; `auth` middleware validates it
- Admin-only routes apply an additional role check in middleware/controller
- Staff routes have their own `staffRoutes.js` — limited to reservation status updates and QR verification
- Frontend sends all requests via `src/services/api.js` which auto-attaches the stored JWT
- Reservation status flow: `pending → confirmed → packed → ready_for_pickup → collected` (or `cancelled`)
- Error responses follow `{ success: false, message: string }` shape from `AppError`
- Paginated list responses: `{ success: true, data: [], total, page, limit }`
- Business rules (min hours before flight, expiry window, max amount) are in `config/index.js` constants

## Known Gaps / In-Progress

- **Tests:** Zero test files exist. TDD not yet applied.
- **Web push:** Schema and library present (`web-push`); frontend service worker not wired up.
- **TypeScript:** Pure JS/JSX — no type checking.
- **Deployment:** No Dockerfile, docker-compose, or CI/CD pipeline yet.
- **Console.log:** ~51 instances in backend; replace with a proper logger (Winston/Pino) before production.
- **Cart persistence:** Cart is localStorage-only; lost on login from another device.
