# Documentation Index

Deep documentation for the **Tunis-Carthage Duty Free Reservation Platform**.

| Document | What it covers |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | System overview, monorepo layout, backend MVC, frontend SPA, request lifecycle, auth model, reservation status machine, external integrations. |
| [API.md](API.md) | Complete REST API reference — every endpoint, auth requirement, request/response shape, rate limits, and error codes. |
| [DATABASE.md](DATABASE.md) | MySQL schema (11 tables), ER diagram, column reference, indexing strategy, seeding, and conventions. |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Environment variables, local + production setup, health checks, and the production-readiness checklist. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Conventions, coding style, branching/commits, testing, and a "where things live" map. |

For a high-level project intro and quick start, see the root [README.md](../README.md).
For AI-assistant guidance, see [CLAUDE.md](../CLAUDE.md).

## At a Glance

- **Purpose:** Travelers reserve duty-free products before their flight at Tunis-Carthage (TUN);
  staff fulfil pickup via QR scan; admins manage catalog, users, and analytics. **No online payment.**
- **Stack:** React 18 + Vite (SPA) · Node.js + Express 4 (REST) · MySQL 8 (raw SQL, no ORM) · JWT auth.
- **Roles:** `traveler`, `staff`, `admin`.
- **Reservation flow:** `pending → confirmed → packed → ready → collected` (`cancelled` / `expired` terminal).
