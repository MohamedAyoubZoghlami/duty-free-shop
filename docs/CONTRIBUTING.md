# Contributing & Development Guide

## Getting Started

See [DEPLOYMENT.md §2](DEPLOYMENT.md#2-local-development) for full local setup. TL;DR:

```bash
# backend
cd backend && cp .env.example .env && npm install && npm run dev
# frontend
cd frontend && npm install && npm run dev
```

## Project Conventions

- **API routes** are prefixed `/api/` and follow REST. New routers are mounted in `backend/server.js`.
- **Layering:** `routes → controllers → models`. Routes wire validation + auth; controllers hold
  request logic; models own SQL. Don't put SQL in controllers.
- **Validation:** every mutating route declares `express-validator` chains, terminated by the
  `validate` middleware. Validate at the boundary — never trust client input.
- **Errors:** throw an `AppError` subclass (`backend/utils/errors.js`) or `next(err)`. The global
  handler returns `{ success, error, code }`. Don't hand-roll error responses.
- **Auth:** guard with `authenticate` + `requireRole(...)` / `requireAdmin`. Use
  `authenticateOptional` for endpoints that differ for anonymous vs. privileged callers.
- **Audit:** wrap admin/staff mutations with `auditAction(action, entityType)`.
- **Money** is `DECIMAL(10,2)` in SQL and handled as fixed-precision — never store as float.
- **Responses:** success envelope `{ success: true, data }`; lists add `{ total, page, limit }`.

## Coding Style

- Small, focused files (≈200-400 lines; 800 max). Organize by feature, not by type.
- Prefer immutable updates (spread/copy) over in-place mutation.
- Handle errors explicitly at every layer; never silently swallow.
- No hardcoded secrets — everything sensitive comes from `config/index.js` / env.
- Replace `console.log` with the project logger once one is introduced (tracked gap).

## Branching & Commits

- Branch off `main`: `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>`.
- **Conventional Commits:** `type: description` where type ∈
  `feat | fix | refactor | docs | test | chore | perf | ci`.
- Keep commits focused; reference the area touched (e.g. `feat: add product CSV export`).

## Pull Requests

1. Rebase on latest `main`.
2. Describe **what** changed and **why**; include a test plan.
3. Ensure `npm test` passes and no secrets / `node_modules` are staged.
4. Update the relevant docs in `docs/` when behavior or endpoints change.

## Testing

```bash
cd backend
npm test                 # jest (NODE_ENV=test)
npm run test:watch
npm run test:coverage
```

- Tests live in `backend/tests/**/*.test.js` and use **Jest + Supertest** against the exported
  `app` (no port binding, no cron side effects).
- Current coverage is minimal (`tests/health.test.js` only) — **new features should ship with tests.**
  Target: unit (models/utils), integration (routes via Supertest), and E2E for critical flows.

## Where Things Live

| I want to… | Look in |
|---|---|
| Add/modify an endpoint | `backend/routes/*` + `backend/controllers/*` |
| Change SQL / schema access | `backend/models/*` |
| Add a business rule / constant | `backend/config/index.js` |
| Add a DB table/column | `database/schema.sql` + a script in `backend/scripts/` |
| Add a page / UI | `frontend/src/pages/*`, `frontend/src/components/*` |
| Add an API call (frontend) | `frontend/src/services/api.js` |
| Add a translation | `frontend/src/translations.js` |

## Documentation Map

| Doc | Purpose |
|---|---|
| [README.md](../README.md) | Project intro + quick start |
| [docs/ARCHITECTURE.md](ARCHITECTURE.md) | System design, layering, request lifecycle |
| [docs/API.md](API.md) | Full REST endpoint reference |
| [docs/DATABASE.md](DATABASE.md) | Schema, relationships, conventions |
| [docs/DEPLOYMENT.md](DEPLOYMENT.md) | Env vars, build, production checklist |
| [CLAUDE.md](../CLAUDE.md) | Guidance for AI coding assistants |
