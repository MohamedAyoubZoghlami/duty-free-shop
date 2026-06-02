# Duty Free Reservation Platform – Airport Tunis-Carthage

A full-stack web application for browsing and reserving duty-free products before travel at Tunis-Carthage International Airport (TUN). Travelers reserve items (no online payment); admins manage inventory and analytics; staff handle in-airport pickup via QR code.

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 5, React Router 6, TanStack React Query 5, React Hook Form + Zod, Tailwind CSS 3, Framer Motion, Chart.js 4, Axios |
| **Backend** | Node.js, Express 4, MySQL2 (raw SQL, no ORM), JWT + bcryptjs, Nodemailer, node-cron, QRCode, web-push |
| **Database** | MySQL — 11 tables, InnoDB, utf8mb4 |
| **Auth** | JWT access + refresh tokens, role-based (traveler / admin / staff) |

## Project Structure

```
duty-free-platform/
├── backend/
│   ├── config/              # DB pool + centralized config/constants
│   ├── controllers/         # Business logic (13 controllers)
│   ├── middlewares/         # Auth, validation, audit logging, rate limiting
│   ├── models/              # Raw SQL data access (User, Product, Category, Reservation)
│   ├── routes/              # 13 route files wired in server.js
│   ├── scripts/             # Admin creation, DB migrations, seed scripts
│   ├── services/            # Email (Nodemailer) + cron jobs
│   ├── utils/               # AppError class, token helpers
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # 16 shared UI components
│   │   ├── context/         # Auth, Language, Currency, Wishlist contexts
│   │   ├── hooks/           # useCart (localStorage cart)
│   │   ├── pages/           # 19 user pages + 8 admin pages
│   │   ├── services/        # Axios API client (auto-attaches JWT)
│   │   ├── translations.js  # EN / FR / AR strings
│   │   ├── App.jsx          # Lazy-loaded routes + role-based redirects
│   │   └── main.jsx
│   └── vite.config.js       # /api proxy → localhost:5000
├── database/
│   ├── schema.sql           # Full 11-table MySQL schema
│   ├── seed.sql             # Basic seed data
│   └── seed_rich.sql        # Rich product/category seed
└── docs/
    ├── README.md            # Documentation index
    ├── ARCHITECTURE.md      # System design & request lifecycle
    ├── API.md               # Full REST API reference
    ├── DATABASE.md          # Schema & data model
    ├── DEPLOYMENT.md        # Env vars & production guide
    └── CONTRIBUTING.md      # Conventions & dev guide
```

## Quick Start

### 1. Database
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed_rich.sql   # optional rich seed
```

### 2. Backend
```bash
cd backend
cp .env.example .env
# Fill in: DB_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET, etc.
npm install
npm run dev
# → http://localhost:5000
```

Create the first admin account:
```bash
node scripts/create-admin.js
# admin@dutyfree-tunis.com / Admin123!
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000  (proxies /api to backend)
```

## Environment Variables (backend/.env)

| Variable | Description |
|---|---|
| `PORT` | Default `5000` |
| `JWT_SECRET` | Access token signing secret |
| `JWT_REFRESH_SECRET` | Refresh token signing secret |
| `DB_HOST / DB_USER / DB_PASSWORD / DB_NAME / DB_PORT` | MySQL connection |
| `CORS_ORIGIN` | e.g. `http://localhost:3000` |
| `EMAIL_HOST / EMAIL_PORT / EMAIL_USER / EMAIL_PASS` | SMTP (optional) |
| `NODE_ENV` | Set `production` to enforce strict secret validation |

## Features

### Traveler
- Register with email verification, login, forgot/reset password
- Browse product catalog with search, category filters, pagination
- Add to cart (client-side), apply promo codes, place reservations
- Track reservation status in real-time (pending → confirmed → packed → ready → collected)
- QR code for in-airport pickup verification
- Write product reviews and star ratings
- Wishlist management
- Multi-language UI (English, French, Arabic)
- Currency display (TND / EUR / USD)

### Admin
- Dashboard KPIs: total reservations, users, products, pending orders
- Chart.js analytics: most reserved products, reservations per month, revenue, category performance
- Full CRUD for products and categories; CSV import/export
- Stock management with low-stock alerts
- Reservation management: view all, update status, mark as collected
- User management: view accounts, ban/unban
- Promo code creation, validation, and deactivation
- Sales reports with date range filters
- Audit log for compliance tracking

### Staff (Pickup Counter)
- Scan customer QR codes
- Update reservation status: packed → ready → collected

## Documentation

Deep documentation lives in [`docs/`](docs/README.md):

| Doc | Covers |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | System design, layering, request lifecycle, auth model |
| [API Reference](docs/API.md) | Every REST endpoint, auth, payloads, error codes |
| [Database](docs/DATABASE.md) | Schema, ER diagram, indexing, seeding |
| [Deployment](docs/DEPLOYMENT.md) | Env vars, production build, readiness checklist |
| [Contributing](docs/CONTRIBUTING.md) | Conventions, testing, "where things live" |

All routes are prefixed `/api/`. Protected routes require `Authorization: Bearer <token>`.

## Known Limitations

- No automated tests (unit, integration, or E2E)
- No Docker / CI/CD pipeline
- Cart is client-side only (localStorage) — not synced across devices
- Web push notifications not fully wired on the frontend
- No TypeScript — pure JS/JSX

## License

ISC.
