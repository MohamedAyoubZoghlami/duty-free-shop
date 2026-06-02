# API Reference — Tunis-Carthage Duty Free Platform

**Base URL:** `http://localhost:5000/api` (development) — all routes are prefixed with `/api`.

**Auth:** Protected endpoints require an `Authorization: Bearer <accessToken>` header. Access tokens
are short-lived (`15m`); use `POST /auth/refresh` to obtain a new one with the refresh token (`30d`).

**Response envelope:**

```jsonc
// Success
{ "success": true, "data": ... }            // shape varies per endpoint
// Paginated list
{ "success": true, "data": [...], "total": 120, "page": 1, "limit": 20 }
// Error
{ "success": false, "error": "Human readable message", "code": "MACHINE_CODE" }
```

**Roles:** `traveler` (default), `staff` (pickup counter), `admin` (back office).

**Rate limits** (per IP, in-memory `express-rate-limit`):

| Scope | Limit |
|---|---|
| Global `/api` | `generalLimiter` |
| Auth endpoints (`/auth/*`) | `authLimiter` (tighter) |
| Reservation creation | `reservationLimiter` |
| Contact form | 5 / hour |

---

## Table of Contents

1. [Health](#health)
2. [Authentication](#authentication) — `/auth`
3. [Users](#users) — `/users`
4. [Products](#products) — `/products`
5. [Categories](#categories) — `/categories`
6. [Reviews](#reviews) — `/reviews`
7. [Reservations](#reservations) — `/reservations`
8. [Flights](#flights) — `/flights`
9. [Contact](#contact) — `/contact`
10. [Staff](#staff) — `/staff`
11. [Admin: Dashboard](#admin-dashboard) — `/admin/dashboard`
12. [Admin: Users](#admin-users) — `/admin/users`
13. [Admin: Products & CSV](#admin-products--csv) — `/admin/products`
14. [Admin: Reports](#admin-reports) — `/admin/reports`
15. [Admin: Reservations](#admin-reservations) — `/admin/reservations`
16. [Admin: Uploads](#admin-uploads) — `/admin/uploads`
17. [Error Codes](#error-codes)

---

## Health

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | — | Liveness probe. Returns API + airport name. |
| `GET` | `/health/db` | — | Readiness probe. Runs `SELECT 1` against MySQL. |

```jsonc
GET /api/health  → 200
{ "success": true, "message": "Tunis-Carthage Duty Free API is running", "airport": "Tunis-Carthage International Airport" }
```

---

## Authentication

Base path: `/auth`. Mutating endpoints are wrapped by `authLimiter`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | — | Create a traveler account; emails a 6-digit verification code. |
| `POST` | `/auth/verify-code` | — | Confirm email with the 6-digit code. |
| `POST` | `/auth/resend-verification` | — | Re-send the verification code. |
| `POST` | `/auth/login` | — | Authenticate; returns access + refresh tokens. |
| `POST` | `/auth/refresh` | refresh token | Exchange refresh token for a new access token. |
| `POST` | `/auth/logout` | Bearer | Invalidate the stored refresh token. |
| `GET` | `/auth/me` | Bearer | Current user profile. |
| `POST` | `/auth/forgot-password` | — | Email a password-reset token. |
| `POST` | `/auth/reset-password` | — | Set a new password using the reset token. |

**Register** — `POST /auth/register`
```jsonc
{ "name": "Amira B.", "email": "amira@example.com", "password": "min 8 chars" }
→ 201 { "success": true, "message": "Verification code sent to your email." }
```

**Verify code** — `POST /auth/verify-code`
```jsonc
{ "email": "amira@example.com", "code": "123456" }
→ 200 { "success": true, "token": "...", "refreshToken": "...", "user": { ... } }
```

**Login** — `POST /auth/login`
```jsonc
{ "email": "amira@example.com", "password": "..." }
→ 200 { "success": true, "token": "...", "refreshToken": "...", "user": { "id", "name", "email", "role" } }
```

**Refresh** — `POST /auth/refresh`
```jsonc
{ "refreshToken": "..." }   → 200 { "success": true, "token": "<new access token>" }
```

**Reset password** — `POST /auth/reset-password`
```jsonc
{ "token": "<from email>", "password": "new min 8 chars" }
```

---

## Users

Base path: `/users`. All endpoints require Bearer auth (own account only).

| Method | Path | Body / Notes |
|---|---|---|
| `PUT` | `/users/profile` | `name?`, `phone_number?`, `passport_number?`, `nationality?`, `date_of_birth?` (ISO 8601), `preferred_language?` (`en`\|`fr`\|`ar`) |
| `PUT` | `/users/password` | `currentPassword`, `newPassword` (min 8) |
| `POST` | `/users/me/avatar` | `multipart/form-data` field `avatar` (image). Returns new `avatar_url`. |
| `DELETE` | `/users/me/avatar` | Remove the profile picture. |

---

## Products

Base path: `/products`. Reads are public with **optional** auth — admin/staff tokens also see
inactive products; everyone else sees only `is_active = 1`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/products` | optional | List with filters & pagination. |
| `GET` | `/products/:id` | optional | Single product. |
| `GET` | `/products/best-sellers` | — | Top products by reserved quantity. |
| `GET` | `/products/new-arrivals` | — | Most recently added products. |
| `GET` | `/products/search-suggest` | — | Autocomplete suggestions (`?q=`). |
| `POST` | `/products` | admin | Create product. |
| `PUT` | `/products/:id` | admin | Update product (all fields optional). |
| `DELETE` | `/products/:id` | admin | Delete product. |

**List query params:** `search`, `category_id`, `page`, `limit`, plus sort/price filters handled by the controller.

**Create body** — `POST /products`
```jsonc
{
  "name": "Chanel No. 5 EDP 100ml",
  "price": 129.90,
  "category_id": 3,
  "stock": 40,                 // optional, default 0
  "description": "…",          // optional
  "image": "https://…"         // optional URL (or upload via /admin/uploads)
}
```

---

## Categories

Base path: `/categories`.

| Method | Path | Auth | Body |
|---|---|---|---|
| `GET` | `/categories` | — | — |
| `GET` | `/categories/:id` | — | — |
| `POST` | `/categories` | admin | `{ "name": "Parfums" }` |
| `PUT` | `/categories/:id` | admin | `{ "name": "…" }` |
| `DELETE` | `/categories/:id` | admin | — (FK `ON DELETE RESTRICT` — fails if products reference it) |

---

## Reviews

Base path: `/reviews`. One review per user per product (DB unique key).

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/reviews/product/:productId` | — | List reviews + rating summary for a product. |
| `POST` | `/reviews/product/:productId` | Bearer | Create/update a review. `{ "rating": 1-5, "comment?": "≤1000 chars" }` |
| `DELETE` | `/reviews/:id` | Bearer | Delete own review (admin may delete any). |

---

## Reservations

Base path: `/reservations`. The QR and receipt endpoints accept the token via `?token=` query
param (so `<img src>` and `window.open` work) **or** the `Authorization` header.

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/reservations` | Bearer | Create a reservation from cart items. Rate-limited. |
| `GET` | `/reservations` | Bearer | List own reservations (paginated). |
| `GET` | `/reservations/:id` | Bearer | Reservation detail (own, or any for admin/staff). |
| `GET` | `/reservations/:id/qr` | Bearer or `?token=` | PNG QR code for pickup. |
| `GET` | `/reservations/:id/receipt` | Bearer or `?token=` | Printable receipt. |
| `GET` | `/reservations/qr/:token` | admin/staff | Look up a reservation by its QR token. |
| `PATCH` | `/reservations/:id/status` | admin/staff | Update status (audited). |
| `POST` | `/reservations/:id/cancel` | Bearer | Cancel own reservation. |

**Create body** — `POST /reservations`
```jsonc
{
  "items": [
    { "productId": 12, "quantity": 2 },   // quantity 1-99, default 1
    { "productId": 7 }
  ],
  "flightNumber": "TU628",                 // optional, ≤20 chars
  "destination": "Paris CDG",              // optional, ≤100 chars
  "notes": "…"                             // optional, ≤500 chars
}
→ 201 { "success": true, "reservation": { "id", "status": "pending", "total_amount", "qr_code_token", ... } }
```

**Status lifecycle:** `pending → confirmed → packed → ready → collected`, with `cancelled` and
`expired` as terminal states. Business rules (min hours before flight, expiry window, max amount)
come from `backend/config/index.js`.

---

## Flights

Base path: `/flights`. Bearer auth required.

| Method | Path | Description |
|---|---|---|
| `GET` | `/flights/verify` | Verify a flight against the OACA Tunis-Carthage schedule. |

```
GET /api/flights/verify?flightNumber=TU628&direction=departure&date=2026-05-16
→ { "success": true, "status": "verified" | "not_found" | "unavailable", "match"?: { ... } }
```
`unavailable` means the upstream schedule could not be reached — the UI may warn but still allow booking.

---

## Contact

Base path: `/contact`. Public, limited to **5 submissions/hour/IP**.

| Method | Path | Body |
|---|---|---|
| `POST` | `/contact` | `name` (2-100), `email`, `subject` (3-200), `message` (10-5000) |

Returns `202 Accepted` once the email is queued.

---

## Staff

Base path: `/staff`. Requires `admin` **or** `staff` role. Status transitions are strictly
enforced and each transition emails the traveler (best-effort).

| Method | Path | Description | Allowed from |
|---|---|---|---|
| `GET` | `/staff/reservations` | List reservations (filter `?status=`, paginated). | — |
| `GET` | `/staff/reservations/qr/:token` | Look up a reservation by QR token. | — |
| `PATCH` | `/staff/reservations/:id/pack` | Mark as `packed`. | `confirmed` |
| `PATCH` | `/staff/reservations/:id/ready` | Mark as `ready`. | `packed` |
| `PATCH` | `/staff/reservations/:id/collect` | Mark as `collected`. | `ready` |

---

## Admin: Dashboard

Base path: `/admin/dashboard`. All require auth; `/sidebar-counts` allows `staff`, everything else
is `admin`-only.

| Method | Path | Role | Returns |
|---|---|---|---|
| `GET` | `/admin/dashboard/sidebar-counts` | admin/staff | Badge counts for the sidebar. |
| `GET` | `/admin/dashboard/stats` | admin | `{ totalReservations, totalUsers, totalProducts, pendingReservations }` |
| `GET` | `/admin/dashboard/most-reserved-products` | admin | `[{ id, name, total_quantity, total_value }]` |
| `GET` | `/admin/dashboard/reservations-per-month` | admin | `[{ month, count }]` |
| `GET` | `/admin/dashboard/sales-simulation` | admin | `{ totalSales, ordersCount, byMonth }` |
| `GET` | `/admin/dashboard/category-performance` | admin | `[{ id, name, items_count, total_quantity, total_value }]` |
| `GET` | `/admin/dashboard/recent-users` | admin | Latest registered users. |
| `GET` | `/admin/dashboard/recent-reservations` | admin | Latest reservations. |

---

## Admin: Users

Base path: `/admin/users`. `admin`-only.

| Method | Path | Description |
|---|---|---|
| `GET` | `/admin/users` | Paginated list. Query: `page`, `limit` (≤100), `search`, `banned` (`true`/`false`). |
| `GET` | `/admin/users/:id` | User detail + 10 most recent reservations. |
| `PATCH` | `/admin/users/:id/ban` | `{ "banned": true\|false }`. Cannot ban an admin. Audited. |

---

## Admin: Products & CSV

Base path: `/admin/products`. `admin`-only. CSV uploads are capped at 5 MB.

| Method | Path | Description |
|---|---|---|
| `POST` | `/admin/products/import` | `multipart/form-data` field `file` (CSV). Bulk upsert. |
| `GET` | `/admin/products/export` | Download current catalog as CSV. |
| `GET` | `/admin/products/import-template` | Blank CSV with headers + example rows. |

> Day-to-day product CRUD lives under [`/products`](#products) (admin-guarded). This namespace is for bulk CSV operations only.

---

## Admin: Reports

Base path: `/admin/reports`. `admin`-only.

| Method | Path | Description |
|---|---|---|
| `GET` | `/admin/reports/sales` | Sales report. Query: `from`, `to`, `format=csv` for download. |
| `GET` | `/admin/reports/low-stock` | Products at or below their `reorder_level`. |

---

## Admin: Reservations

Base path: `/admin/reservations`. Requires `admin` or `staff`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/admin/reservations` | List all reservations (admin/staff view). |
| `PATCH` | `/admin/reservations/:id/status` | Set status to one of `pending`, `confirmed`, `packed`, `ready`, `collected`, `cancelled`. |

---

## Admin: Uploads

Base path: `/admin/uploads`. `admin`-only.

| Method | Path | Description |
|---|---|---|
| `POST` | `/admin/uploads/product-image` | `multipart/form-data` field `image`. Returns the served `/uploads/...` URL. |

Uploaded files are served as static assets from `/uploads` with a 7-day immutable cache.

---

## Error Codes

| HTTP | Meaning | Body shape |
|---|---|---|
| `400` | Validation / bad request | `{ success: false, error, code, details? }` |
| `401` | Missing or invalid token | `{ success: false, error, code }` |
| `403` | Forbidden (role check failed / banned) | `{ success: false, error, code }` |
| `404` | Not found | `{ success: false, error, code }` |
| `409` | Conflict (e.g. duplicate email/SKU) | `{ success: false, error, code }` |
| `429` | Rate limit exceeded | `{ success: false, error }` |
| `500` | Server error | `{ success: false, error }` |
| `502` | Upstream/email/external service failure | `{ success: false, error, code }` |

Errors are produced by the `AppError` hierarchy in `backend/utils/errors.js` and serialized by the
global handler in `backend/middlewares/errorHandler.js`. Each response carries the request id
(`requestId` middleware) for log correlation.
