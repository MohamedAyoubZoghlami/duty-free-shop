# Database Reference

**Engine:** MySQL 8 / InnoDB · **Charset:** `utf8mb4` · **Collation:** `utf8mb4_unicode_ci`
**Database:** `duty_free_db` (override via `DB_NAME`). Defined in [`database/schema.sql`](../database/schema.sql).

Data access is **raw parameterized SQL** through a `mysql2` connection pool
(`backend/config/database.js`) — there is no ORM. Models live in `backend/models/`.

## Entity-Relationship Overview

```
                         ┌──────────────┐
                         │  categories  │
                         └──────┬───────┘
                                │ 1
                                │           ┌────────────────┐
                                │ N         │ product_reviews│
                         ┌──────▼───────┐ 1 │ (rating 1-5)   │
                         │   products   ├───◄┤ user+product   │
                         └──────┬───────┘ N └───────┬────────┘
                                │ 1                  │ N
                                │ N                  │ 1
              ┌─────────────────▼─────┐      ┌───────▼──────┐
              │  reservation_items    │  N   │    users     │
              │  (line items)         ├─────►│ traveler/    │
              └───────────┬───────────┘  1   │ admin/staff  │
                          │ N               └───────┬──────┘
                          │ 1                       │ 1
                   ┌──────▼───────┐  N              │ N
                   │ reservations ├─────────────────┘
                   │ (header)     │
                   └──────┬───────┘
                          │ N → 1 (counter_id, SET NULL)
                   ┌──────▼───────┐
                   │ pickup_points│
                   └──────────────┘

   standalone:  duty_free_limits · audit_log · email_notifications
```

## Tables (11)

| Table | Rows represent | Key relationships |
|---|---|---|
| `users` | Travelers, admins, staff (by `role`) | parent of reservations, reviews |
| `categories` | Product categories | parent of products |
| `products` | Catalog items | `category_id → categories` (RESTRICT) |
| `product_reviews` | Star rating + comment | `user_id`, `product_id` (CASCADE); unique per pair |
| `pickup_points` | Airport counters | referenced by `reservations.counter_id` |
| `duty_free_limits` | Per-category regulatory quotas | standalone reference data |
| `reservations` | Reservation header | `user_id` (CASCADE), `counter_id` (SET NULL) |
| `reservation_items` | Line items | `reservation_id` (CASCADE), `product_id` (RESTRICT) |
| `audit_log` | Admin/staff action trail | loose `user_id`; JSON old/new values |
| `email_notifications` | Outbound email delivery log | `user_id`, `reservation_id` |

> **Wishlist** is intentionally **not** a table — it is stored client-side in `localStorage`
> (`df_wishlist_<userId>`). See [ARCHITECTURE.md](ARCHITECTURE.md#5-frontend-react-spa).

## Selected Column Reference

### `users`
| Column | Type | Notes |
|---|---|---|
| `id` | INT PK | |
| `name`, `email` | VARCHAR | `email` UNIQUE, indexed |
| `password` | VARCHAR(255) | bcrypt hash |
| `role` | ENUM | `traveler` (default), `admin`, `staff` |
| `phone_number`, `passport_number`, `nationality`, `date_of_birth` | | optional profile |
| `preferred_language` | ENUM | `en` / `fr` / `ar` (default `fr`) |
| `avatar_url` | VARCHAR(500) | served from `/uploads` |
| `is_banned`, `is_email_verified` | TINYINT(1) | flags |
| `email_verification_token` / `_expires` | | 6-digit verify flow |
| `password_reset_token` / `_expires` | | reset flow |
| `refresh_token_hash` | VARCHAR(255) | current refresh token (logout invalidates) |
| `last_login`, `created_at`, `updated_at` | | timestamps |

### `products`
| Column | Type | Notes |
|---|---|---|
| `price` | DECIMAL(10,2) | |
| `category_id` | INT FK | `ON DELETE RESTRICT` |
| `stock`, `reorder_level` | INT | low-stock = `stock ≤ reorder_level` |
| `sku` | VARCHAR(100) | UNIQUE (nullable) |
| `age_restricted` | TINYINT(1) | alcohol/tobacco |
| `alcohol_volume_ml`, `alcohol_percentage`, `country_of_origin`, `weight_grams` | | duty-free metadata |
| `is_active` | TINYINT(1) | inactive hidden from non-admins |

### `reservations`
| Column | Type | Notes |
|---|---|---|
| `user_id` | INT FK | `ON DELETE CASCADE` |
| `status` | ENUM | `pending`, `confirmed`, `packed`, `ready`, `collected`, `cancelled`, `expired` |
| `total_amount` | DECIMAL(10,2) | computed from line items |
| `payment_status` | ENUM | `pending` / `paid` / `refunded` (no online payment — fulfilled at counter) |
| `qr_code_token` | VARCHAR(255) | UNIQUE; encodes pickup verification |
| `pickup_window_start/_end`, `collected_at`, `collected_by_staff_id`, `counter_id` | | fulfillment |
| `expires_at` | DATETIME | used by the cron expiry job |
| `flight_number`, `departure_date`, `departure_time`, `flight_direction`, `flight_destination` | | per-reservation flight info |

### `reservation_items`
`reservation_id` (CASCADE) + `product_id` (RESTRICT), `quantity`, `unit_price` (price snapshot at
reservation time so later catalog changes don't rewrite history).

### `audit_log`
`action`, `entity_type`, `entity_id`, `old_value`/`new_value` (JSON), `ip_address`, `user_agent`.
Written by the `auditAction` middleware on admin/staff mutations.

## Indexing Strategy

Hot lookup paths are explicitly indexed: `users(email, role, passport_number, is_banned)`,
`products(category_id, name, is_active)`, `reservations(user_id, status, reservation_date,
expires_at, qr_code_token)`, `reservation_items(reservation_id, product_id)`,
`audit_log(user_id, entity_type+entity_id, created_at)`. Unique constraints enforce one review per
user/product, unique SKU, and unique QR token.

## Setup & Seeding

```bash
mysql -u root -p < database/schema.sql       # create db + 11 tables
mysql -u root -p < database/seed.sql          # minimal seed
mysql -u root -p < database/seed_rich.sql     # full product/category catalog
```

Then create the first admin and (optionally) re-seed via Node scripts:

```bash
cd backend
node scripts/create-admin.js   # admin@dutyfree-tunis.com / Admin123!
node scripts/seed-rich.js      # programmatic catalog seed
node scripts/migrate.js        # run pending migrations
```

> ⚠️ Change the default admin password immediately after first login in any shared environment.

## Conventions

- **Money:** `DECIMAL(10,2)` everywhere — never floats.
- **Timestamps:** `created_at` / `updated_at` with `ON UPDATE CURRENT_TIMESTAMP`.
- **Soft state via flags:** `is_active`, `is_banned` rather than row deletion where history matters.
- **Referential integrity:** CASCADE for owned children (items, reviews), RESTRICT where deletion
  would orphan financial/historical data (a product referenced by a reservation item cannot be deleted).
