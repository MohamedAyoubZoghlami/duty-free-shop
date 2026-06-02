# Architecture

> Tunis-Carthage (TUN) duty-free **reservation** platform. Travelers reserve items before their
> flight (no online payment); staff fulfil pickup at the airport via QR scan; admins manage the
> catalog, users, and analytics.

## 1. System Overview

```
┌─────────────────────────────┐         ┌──────────────────────────────┐
│        Frontend (SPA)       │  HTTPS  │        Backend (REST API)    │
│  React 18 + Vite 5          │ ──────► │  Node.js + Express 4         │
│  React Router, React Query  │  /api   │  JWT auth, role guards       │
│  Tailwind, Framer Motion    │ ◄────── │  MVC: routes→controllers→    │
│  Axios (auto Bearer token)  │  JSON   │       models (raw SQL)       │
└─────────────────────────────┘         └───────────────┬──────────────┘
        │ localStorage                                   │ mysql2 pool
        │ (cart, wishlist, tokens)                       ▼
        │                                  ┌──────────────────────────────┐
        │                                  │        MySQL 8 (InnoDB)      │
        │                                  │  11 tables, utf8mb4          │
        │                                  └──────────────────────────────┘
        │                                                │
        │                          ┌─────────────────────┼─────────────────────┐
        │                          ▼                     ▼                     ▼
        │                   Nodemailer (SMTP)     node-cron (expiry)    OACA flight schedule
        │                   email notifications   auto-expire reservs.  flight verification
        ▼
   Static /uploads (product images, avatars) served by Express
```

Two **independently runnable** services in one monorepo. The frontend dev server proxies `/api` to
the backend (`frontend/vite.config.js`); in production the SPA is built to static files and the API
is served separately.

## 2. Repository Layout

```
duty-free-platform/
├── backend/          Express REST API (see §4)
├── frontend/         React SPA (see §5)
├── database/         schema.sql + seed scripts (see DATABASE.md)
├── docs/             This documentation set
├── CLAUDE.md         Repo guide for AI assistants
└── README.md         Quick start
```

## 3. Request Lifecycle (backend)

`backend/server.js` mounts middleware in a deliberate order:

```
requestId → helmet → compression → morgan(dev) → cors → json/urlencoded
  → /uploads static (before the limiter, so assets don't burn API quota)
  → /api generalLimiter
  → feature routers (/api/auth, /api/products, …)
  → /api/health, /api/health/db
  → notFoundHandler (404)
  → errorHandler (last; serializes AppError)
```

Key points:
- `app.set('trust proxy', 1)` so rate limiting and IP logging work behind a reverse proxy.
- The server only binds a port and starts cron when run directly (`require.main === module`), so
  `require('./server')` in tests gives a side-effect-free `app` for Supertest.
- Static uploads use a 7-day immutable cache and `fallthrough: false` (missing file → 404, not API).

## 4. Backend (MVC, no ORM)

| Layer | Directory | Responsibility |
|---|---|---|
| **Routes** | `routes/` (15 files) | Define paths, attach validators + auth guards, delegate to controllers. |
| **Controllers** | `controllers/` (10 files) | Orchestrate request/response; call models & services. |
| **Models** | `models/` (`User`, `Product`, `Category`, `Reservation`) | Raw parameterized SQL via `mysql2`. |
| **Middlewares** | `middlewares/` | `auth`, `validate`, `auditLog`, `rateLimiter`, `requestId`, `upload`, `errorHandler`. |
| **Services** | `services/` | `emailService` (Nodemailer), `cronService` (node-cron expiry), `flightService` (OACA lookup). |
| **Config** | `config/` | `database.js` (pool), `index.js` (env-driven constants). |
| **Utils** | `utils/` | `errors.js` (`AppError` hierarchy), `tokenUtils.js` (JWT helpers). |

### Auth & Authorization
- **Tokens:** JWT access token (`15m`) + refresh token (`30d`), signed with separate secrets.
  `JWT_SECRET` / `JWT_REFRESH_SECRET` are **mandatory in production** (`config/index.js` throws if absent).
- **`authenticate`** — verifies the Bearer token, loads `req.user` / `req.userId`.
- **`authenticateOptional`** — attaches the user if a valid token is present, else continues anonymously
  (used by product reads so admins see inactive items).
- **`requireRole(...roles)`** / **`requireAdmin`** — role gates after `authenticate`.
- **Query-token shim** — `/reservations/:id/qr` and `/receipt` accept `?token=` so `<img>` tags and
  `window.open` can authenticate without headers.

### Cross-cutting concerns
- **Validation:** `express-validator` chains per route → `validate` middleware → `400` with details.
- **Audit log:** `auditAction(action, entityType)` records admin/staff mutations to the `audit_log` table.
- **Rate limiting:** layered limiters (global, auth, reservation, contact) — see [API.md](API.md).
- **Errors:** controllers `throw`/`next(AppError)`; the global handler emits the `{ success, error, code }` envelope and logs with the request id.

## 5. Frontend (React SPA)

| Concern | Location |
|---|---|
| Routing | `src/App.jsx` — lazy-loaded routes, role-based redirects (traveler / admin / staff). |
| HTTP | `src/services/api.js` — single Axios instance; auto-attaches the stored Bearer token; handles refresh. |
| Auth state | `src/context/AuthContext.jsx` |
| i18n | `src/context/LanguageContext.jsx` + `src/translations.js` (EN / FR / AR) |
| Currency | `src/context/CurrencyContext.jsx` (TND / EUR / USD display) |
| Cart | `src/context/CartContext.jsx` + `src/hooks/useCart.js` (localStorage) |
| Wishlist | `src/context/WishlistContext.jsx` (localStorage, `df_wishlist_<userId>`) |
| Pages | `src/pages/` (traveler) + `src/pages/admin/` (back office) + `Staff.jsx` (counter) |
| Server state | TanStack React Query (caching, refetch) |

State strategy: **server state** via React Query; **session/UI state** via React Context;
**device-local state** (cart, wishlist, tokens) via localStorage.

## 6. Domain Model & Status Flow

Reservation status machine (enforced server-side):

```
pending ──confirm──► confirmed ──pack──► packed ──ready──► ready ──collect──► collected
   │                     │                   │                │
   └──────────── cancelled ◄────────────────┘                │
                                                             (terminal)
   pending/confirmed ──(cron, past flight)──► expired
```

- Staff transitions (`/staff/*`) are **strictly sequential** and reject invalid jumps.
- `cronService` auto-expires reservations whose flight has departed.
- Each transition fires a best-effort status email (failure is logged, never rolled back).

## 7. External Integrations

| Integration | Module | Failure behavior |
|---|---|---|
| SMTP email | `services/emailService.js` | Degrades gracefully; logs and continues. |
| Flight schedule (OACA) | `services/flightService.js` | Returns `unavailable`; UI may still allow booking. |
| QR codes | `qrcode` lib | Generated per reservation token. |

## 8. Known Gaps

See [README.md](../README.md#known-limitations) — notably: minimal automated tests, no Docker/CI yet,
client-side-only cart, and `console.log` usage pending a structured logger. Track these in
[DEPLOYMENT.md](DEPLOYMENT.md#production-readiness-checklist).
