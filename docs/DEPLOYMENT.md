# Deployment Guide

How to run the Tunis-Carthage Duty Free platform in development and ship it to production.

## 1. Prerequisites

| Tool | Version |
|---|---|
| Node.js | ≥ 18 LTS |
| npm | ≥ 9 |
| MySQL | 8.x |

## 2. Local Development

```bash
# 1. Database
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed_rich.sql        # optional catalog

# 2. Backend
cd backend
cp .env.example .env                              # then fill in real values
npm install
node scripts/create-admin.js                      # admin@dutyfree-tunis.com / Admin123!
npm run dev                                        # http://localhost:5000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                                        # http://localhost:3000 (proxies /api → :5000)
```

## 3. Environment Variables (`backend/.env`)

Copy from `backend/.env.example`. Reference:

| Variable | Required | Default | Notes |
|---|---|---|---|
| `PORT` | — | `5000` | API port |
| `NODE_ENV` | — | `development` | Set `production` to enforce strict secret validation |
| `JWT_SECRET` | **prod** | dev fallback | Access-token secret. Server throws on boot if missing in prod. |
| `JWT_REFRESH_SECRET` | **prod** | dev fallback | Refresh-token secret. Same. |
| `JWT_EXPIRES_IN` | — | `15m` | Access-token TTL |
| `JWT_REFRESH_EXPIRES_IN` | — | `30d` | Refresh-token TTL |
| `DB_HOST` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` / `DB_PORT` | ✓ | `localhost` / `root` / — / `duty_free_db` / `3306` | MySQL connection |
| `CORS_ORIGIN` | ✓ | `http://localhost:3000` | Comma-separated origins, or `*` |
| `FRONTEND_URL` | — | `http://localhost:3000` | Used in email links |
| `EMAIL_HOST` / `EMAIL_PORT` / `EMAIL_SECURE` / `EMAIL_USER` / `EMAIL_PASS` / `EMAIL_FROM` | — | Gmail example | SMTP (degrades gracefully if unset) |
| `SUPPORT_EMAIL` | — | `EMAIL_USER` | Where contact-form messages are delivered |
| `AIRPORT_NAME` / `AIRPORT_CODE` | — | Tunis-Carthage / `TUN` | Branding |
| `TAX_RATE` | — | `0.19` | Tunisia VAT |
| `MIN_RESERVATION_HOURS_BEFORE_FLIGHT` | — | `12` | Booking cutoff |
| `RESERVATION_EXPIRY_HOURS` | — | `48` | Auto-expire window |
| `MAX_RESERVATION_AMOUNT` | — | `5000` | Per-reservation cap (TND) |
| `MAX_RESERVATION_DAYS_AHEAD` | — | `10` | Flight must depart within N days |

> **Never commit `.env`.** It is git-ignored. Only `.env.example` (no real secrets) is tracked.

## 4. Production Build

**Frontend** — static bundle:
```bash
cd frontend
npm ci
npm run build            # → frontend/dist/  (serve via Nginx/CDN/static host)
```

**Backend** — long-running Node process:
```bash
cd backend
npm ci --omit=dev
NODE_ENV=production node server.js     # or: npm run start:prod
```

Run the API under a process manager (PM2 / systemd) and behind a reverse proxy (Nginx) terminating
TLS. The app already calls `app.set('trust proxy', 1)` for correct client IPs and rate limiting.

Example PM2:
```bash
pm2 start server.js --name duty-free-api --env production
pm2 save && pm2 startup
```

Example Nginx (SPA + API):
```nginx
location /api/      { proxy_pass http://127.0.0.1:5000; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; }
location /uploads/  { proxy_pass http://127.0.0.1:5000; }
location /          { root /var/www/duty-free/dist; try_files $uri /index.html; }
```

## 5. Health Checks

| Endpoint | Use |
|---|---|
| `GET /api/health` | Liveness (load balancer) |
| `GET /api/health/db` | Readiness (DB reachable) |

## 6. Operational Notes

- **Cron:** `services/cronService.js` auto-expires reservations past their flight. It starts only
  when the server is run directly (not when imported by tests).
- **Email:** SMTP is verified on boot (`verifyTransport`); failures are logged but non-fatal.
- **Uploads:** Stored under `backend/uploads/` and served at `/uploads`. This directory is **runtime
  state** — git-ignored. Back it up / mount a persistent volume in production (or move to object storage).
- **Logs:** Currently `console.*` + `morgan` (dev only). Swap in a structured logger before scale.

## 7. Production Readiness Checklist

- [ ] `NODE_ENV=production` and strong, unique `JWT_SECRET` / `JWT_REFRESH_SECRET`
- [ ] Dedicated MySQL user (not `root`) with least privilege
- [ ] `CORS_ORIGIN` locked to the real frontend origin(s)
- [ ] TLS terminated at the proxy; HSTS enabled
- [ ] Persistent storage/backup for `backend/uploads/` and the database
- [ ] SMTP credentials configured (or notifications intentionally disabled)
- [ ] Default admin password rotated
- [ ] Process manager with auto-restart + log rotation
- [ ] Rate-limit store moved to Redis if running multiple instances (current limiter is in-memory)
- [ ] Structured logging in place of `console.log`
- [ ] CI pipeline running `npm test` (see [CONTRIBUTING.md](CONTRIBUTING.md))

> **Not yet provided:** Dockerfile, docker-compose, and CI/CD pipeline. See
> [README.md](../README.md#known-limitations).
