# Project Context — Master Prompt 3 Handoff

This document preserves the exact implementation state, architecture decisions, verification results, and deployment readiness for **Master Prompt 3**.

---

## 1. Repository & Stack Baseline

- **Workspace Root**: `e:\Internship\incubyte-event-booking`
- **Git Branch**: `main`
- **Runtime**: Node.js `v24.19.0`, npm `11.17.0`
- **Database Provider**: Supabase Managed PostgreSQL (accessed exclusively via Express + Prisma ORM)
  - `DATABASE_URL`: Supabase PgBouncer Transaction Pooler (port `6543`, `?pgbouncer=true&sslmode=require`)
  - `DIRECT_URL`: Supabase IPv4 Session Pooler (port `5432`, `?sslmode=require`) for Prisma migrations (note: `db.<ref>.supabase.co` is IPv6-only on networks without IPv6 routing)
  - `TEST_DATABASE_URL`: Isolated `?schema=event_booking_test&sslmode=require` schema on Supabase so automated integration cleanup never touches `public` data.

---

## 2. Actual Implemented Features & Endpoints

### Backend (`backend/src/`)
- **Health**: `GET /api/health`
- **Authentication & Security**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` (`HttpOnly` `SameSite` cookies + double-submit `X-CSRF-Token` protection + `Authorization: Bearer` support, `bcrypt` hashing, role escalation prevention).
- **Event Management**: `GET /api/events`, `GET /api/events/search`, `GET /api/events/admin/stats`, `GET /api/events/:id`, `POST /api/events`, `PUT /api/events/:id` (uses PostgreSQL `FOR UPDATE` row locking inside `$transaction` to preserve concurrent bookings when modifying `totalSeats`), `DELETE /api/events/:id` (protected by `EVENT_HAS_BOOKINGS` + `ON DELETE RESTRICT`), `POST /api/events/:id/add-seats`.
- **Booking Engine**: `POST /api/events/:id/book` (atomic conditional SQL `UPDATE` + `Prisma.Decimal` total calculation inside `$transaction`), `GET /api/bookings/me`, `POST /api/bookings/:id/cancel` (transactional conditional `UPDATE` + atomic seat restoration).

### Frontend (`frontend/src/`)
- **Public Routes**: `/events`, `/events/:id`, `/login`, `/register`, `/access-denied`, `*`
- **Authenticated Routes**: `/my-bookings`
- **Admin Routes (`requireAdmin`)**: `/admin`, `/admin/events`, `/admin/events/new`, `/admin/events/:id/edit` (admin catalog queries with `includePast: true`, `toDate` search filter normalized to end-of-day `23:59:59.999Z`).

---

## 3. Database Schema, Migrations & Seed Status

- `backend/prisma/migrations/20261210164929_init_core_schema/migration.sql` generated and applied to both `public` and `event_booking_test` schemas on Supabase PostgreSQL, including PostgreSQL `CHECK` constraints (`chk_events_ticket_price_non_negative`, `chk_events_total_seats_positive`, `chk_events_available_seats_bounds`, `chk_bookings_tickets_positive`, `chk_bookings_unit_price_non_negative`, `chk_bookings_total_price_non_negative`).
- `backend/prisma/seed.ts` executed successfully against Supabase `public` schema, seeding 2 development accounts (`ADMIN` and `USER`) and 6 upcoming sample events.

---

## 4. Verified Test & Build Status (Observed Post-Final-Edit)

- **Backend Unit & Supertest Suites (`npm run test:unit`)**: **8 suites passed, 62 tests passed**.
- **Backend PostgreSQL Integration & Concurrency Suites (`npm run test:integration`)**: **2 suites passed, 4 tests passed** against isolated `event_booking_test` on Supabase:
  - Simultaneous 2-seat booking race test (`[201, 409]`, `availableSeats === 0`, 1 booking row)
  - Simultaneous cancellation race test (`[200, 409]`, `availableSeats === 2`, `CANCELLED` status)
  - PostgreSQL transaction rollback test (FK failure in `tx.booking.create` rolls back seat decrement cleanly)
  - Event update seat bounds, `add-seats`, and `delete` protection against PostgreSQL
  - User registration persistence and duplicate email rejection against PostgreSQL
- **Live Server Probe (`node dist/server.js`)**: Connected to Supabase PgBouncer `:6543`, `GET /api/health` (`200`), `GET /api/events` (`200`, `6` seeded events returned).
- **Backend TypeScript, ESLint, Prettier, Build**: **Passed** (`0` errors, `0` warnings).
- **Frontend Vitest Suites (`npm test`)**: **4 test files passed, 12 tests passed**.
- **Frontend TypeScript, ESLint, Prettier, Vite Build**: **Passed** (`0` errors, `0` warnings).

---

## 5. Exact Next Steps for Master Prompt 3

1. Perform live browser E2E walkthrough across Vite + Express + Supabase (register, login, search/filter, book, cancel, admin CRUD + add seats) and capture screenshots/test reports if desired.
2. Complete production deployment configuration and verification for Render (backend) and Vercel (frontend), updating `FRONTEND_URL` / `VITE_API_BASE_URL` and CORS/cookie settings for the live domains.
3. Rotate the Supabase database password in the Supabase dashboard before final submission (since credentials were shared in chat during setup), and prepare final assessment documentation.
