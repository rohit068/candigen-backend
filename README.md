# Talnt API

Interview & assessment platform backend — NestJS, TypeORM, JWT auth, role-based access.

## Requirements

- Node.js 18+
- PostgreSQL 14+
- Redis (optional; for session store, rate limiting, login lockout — in-memory fallback when `REDIS_URL` is unset)
- npm or yarn

## Setup

1. **Clone and install**

   ```bash
   cd talnt
   npm install
   ```

2. **Environment**

   Copy `.env.example` to `.env` and set values:

   ```bash
   cp .env.example .env
   ```

   Required for local run:

   - `DATABASE_URL` — PostgreSQL connection string (e.g. `postgresql://user:password@localhost:5432/talnt`)
   - `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — min 32 characters each

3. **Database and migrations**

   Create the DB, then run migrations (schema is created only via migrations):

   ```bash
   # Run all pending migrations
   npm run migration:run

   # Seed RBAC (roles, permissions, role-permission mapping)
   npm run seed:rbac
   ```

   To generate a new migration after entity changes:

   ```bash
   npm run migration:generate
   # Or with a custom name:
   npm run migration:generate:custom -- src/database/migrations/YourMigrationName -d src/database/data-source.ts
   ```

   Revert last migration:

   ```bash
   npm run migration:revert
   ```

## Run

```bash
# Development
npm run start:dev

# Production build
npm run build
npm run start:prod
```

- API: `http://localhost:3000/api` (or `PORT` / `API_PREFIX` from `.env`)
- Swagger: `http://localhost:3000/api/docs`

## Scripts

| Script                 | Description                          |
|------------------------|--------------------------------------|
| `npm run start:dev`    | Start with watch                     |
| `npm run build`       | Build for production                 |
| `npm run start:prod`   | Run production build                |
| `npm run migration:run` | Apply pending migrations             |
| `npm run migration:generate` | Generate migration from entities |
| `npm run migration:revert`  | Revert last migration          |
| `npm run seed:rbac`         | Seed roles, permissions, role-permissions |
| `npm run test`         | Unit tests                           |
| `npm run test:e2e`     | E2E tests                            |
| `npm run lint`         | Lint and fix                         |

## Features

- **Auth**: Register, login, refresh token, logout (JWT)
- **Google OAuth**: Social login via Passport.js (set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`)
- **Password reset**: Token + expiry + email (`POST /auth/forgot-password`, `POST /auth/reset-password`); uses `RESEND_API_KEY` for reset emails
- **Roles**: `CANDIDATE`, `COMPANY_ADMIN`, `COLLEGE_ADMIN`, `SUPER_ADMIN` with guards
- **Email verification**: Resend (set `RESEND_API_KEY`, `EMAIL_FROM`)
- **Rate limiting**: Global throttling (100 req/min when Redis is used; in-memory otherwise). Configure via `REDIS_URL`.
- **Redis**: Session store, rate-limit storage, login lockout persistence. Optional; set `REDIS_URL` (e.g. `redis://localhost:6379`).
- **Generic API response**: All success/error responses use a standard envelope
- **Logging**: `AppLoggerService` (inject with context)

## INFRA

- **Redis**: For production, set `REDIS_URL` so rate limiting and login lockout are shared across instances. Without it, throttling and lockout use in-memory storage (single-instance only).
- Run Redis locally: `redis-server` (default port 6379).

## Staging / deploy

- Set `NODE_ENV=production`, `DATABASE_URL`, and secrets in the host environment.
- Run `npm run migration:run` as part of deploy before starting the app.
- No `synchronize` — schema is managed only by migrations.
