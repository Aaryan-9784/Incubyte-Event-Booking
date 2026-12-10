# Project Context — Master Prompt 3 Handoff

This document preserves the exact implementation state, architecture decisions, verification results, and pending external prerequisites so **Master Prompt 3** can focus on live database verification, deployment hardening, and final Incubyte assessment submission.

---

## 1. Repository & Stack Baseline

- **Workspace Root**: `e:\Internship\incubyte-event-booking`
- **Git Branch**: `main`
- **Runtime**: Node.js `v24.19.0`, npm `11.17.0`
- **Database Provider**: Supabase Managed PostgreSQL (accessed exclusively via Express + Prisma ORM)

---

## 2. Actual Implemented Features & Endpoints

### Backend (`backend/src/`)
- **Health**: `GET /api/health`
- **Authentication & Security** (`src/routes/auth.routes.ts`, `src/middleware/auth.middleware.ts`, `src/utils/cookies.ts`):
  - `POST /api/auth/register` (strict Zod validation blocking role escalation, email normalization, `bcrypt` hashing, issues JWT + `HttpOnly` `access_token` & `csrf_token` cookies)
  - `POST /api/auth/login` (validates credentials, issues JWT + `HttpOnly` cookies + `csrfToken`)
  - `POST /api/auth/logout` (clears `access_token` & `csrf_token` cookies)
  - `GET /api/auth/me` (supports `Authorization: Bearer` or `HttpOnly` `access_token` cookie; returns safe user + `csrfToken`)
  - Double-submit CSRF check (`X-CSRF-Token` vs `HttpOnly` `csrf_token` cookie via `timingSafeEqual`) enforced on state-changing cookie-authenticated requests.
- **Event Management** (`src/routes/event.routes.ts`, `src/services/event.service.ts`, `src/repositories/event.repository.ts`):
  - `GET /api/events` (public upcoming events, paginated & sorted)
  - `GET /api/events/search` (public multi-filter DB query: `name`, `venue`, `category`, `fromDate`, `toDate`, `minPrice`, `maxPrice`, `availableOnly`, pagination)
  - `GET /api/events/admin/stats` (`ADMIN` aggregate metrics)
  - `GET /api/events/:id` (public single event detail)
  - `POST /api/events` (`ADMIN` create event, duplicate `eventCode` check, future date check, `availableSeats = totalSeats`)
  - `PUT /api/events/:id` (`ADMIN` update event preserving booked seats)
  - `DELETE /api/events/:id` (`ADMIN` delete event, blocked with `409 EVENT_HAS_BOOKINGS` if bookings exist)
  - `POST /api/events/:id/add-seats` (`ADMIN` atomic increment of `totalSeats` & `availableSeats`)
- **Booking Engine** (`src/routes/booking.routes.ts`, `src/services/booking.service.ts`, `src/repositories/booking.repository.ts`):
  - `POST /api/events/:id/book` (authenticated; `prisma.$transaction` + atomic conditional SQL `UPDATE events SET available_seats = available_seats - tickets WHERE id = $1 AND available_seats >= tickets AND event_date_time > $now`, server-side `Prisma.Decimal` total price calculation, price snapshot preservation)
  - `GET /api/bookings/me` (authenticated user's bookings only, paginated, includes event summary)
  - `POST /api/bookings/:id/cancel` (authenticated owner only; transactional conditional `UPDATE bookings SET status = 'CANCELLED' ... WHERE status = 'CONFIRMED'` + atomic seat restoration, rejects past events and double-cancellation)

### Frontend (`frontend/src/`)
- **Public Routes**: `/events`, `/events/:id`, `/login`, `/register`, `/access-denied`, `*` (`NotFoundPage`)
- **Authenticated Routes**: `/my-bookings`
- **Admin Routes (`requireAdmin`)**: `/admin`, `/admin/events`, `/admin/events/new`, `/admin/events/:id/edit`
- **Architecture**: Axios (`withCredentials: true`, in-memory CSRF token interceptor — zero `localStorage`), TanStack Query hooks (`useEvents`, `useBookings`), React Hook Form + Zod schemas, Tailwind CSS v4 design tokens, accessible `Input`/`Select`/`Modal`/`ConfirmationDialog`/`ToastContainer` components.

---

## 3. Database Schema, Migrations & Seed Status

- `backend/prisma/schema.prisma`: `User`, `Event`, `Booking` models with `UserRole`, `EventCategory`, `BookingStatus` enums, `Decimal` monetary columns, `Timestamptz(6)` timestamps, `ON DELETE RESTRICT` foreign keys, and indexes.
- `backend/prisma/sql/01_check_constraints.sql`: PostgreSQL `CHECK` constraints (`available_seats >= 0 AND available_seats <= total_seats`, `ticket_price >= 0`, `tickets > 0`, `total_seats > 0`).
- `backend/prisma/seed.ts`: Environment-driven seed script (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_EMAIL`, `SEED_USER_PASSWORD`).
- **Pending External Setup**: `backend/prisma/migrations/` has not yet been generated/applied because Supabase PostgreSQL credentials (`DATABASE_URL`, `DIRECT_URL`, `TEST_DATABASE_URL`) were deferred by the user until project completion.

---

## 4. Verified Test & Build Status (Latest Run)

- **Backend Unit & Supertest Suites (`npm run test:unit`)**: **8 suites passed, 62 tests passed** (`jwt`, `password`, `auth.service`, `auth.routes` incl. cookie/CSRF, `event.service`, `event.routes`, `booking.service`, `booking.routes`).
- **Backend Static & Build (`typecheck`, `lint`, `format:check`, `build`)**: **Passed** (0 errors, 0 warnings).
- **Frontend Vitest Suites (`npm test`)**: **4 test files passed, 10 tests passed** (`App.test.tsx`, `AuthPages.test.tsx`, `EventsAndBooking.test.tsx`, `AdminPages.test.tsx`).
- **Frontend Static & Build (`typecheck`, `lint`, `format:check`, `build`)**: **Passed** (0 errors, 0 warnings; Vite production bundle built).
- **Backend PostgreSQL Integration & Concurrency Suites (`npm run test:integration`)**: Written (`tests/integration/auth.integration.test.ts` and `tests/integration/event-booking.integration.test.ts`), **not executed yet** because `TEST_DATABASE_URL` is not configured.

---

## 5. Exact Next Steps for Master Prompt 3

1. Populate `backend/.env` and `backend/.env.test` with the user-provided Supabase PostgreSQL URLs, generate/apply initial Prisma migration (`npx prisma migrate dev --name init_core_schema`), apply `backend/prisma/sql/01_check_constraints.sql`, and run `npm run prisma:seed`.
2. Execute `cd backend && npm run test:integration` to verify real PostgreSQL persistence and simultaneous concurrency tests.
3. Run live full-stack end-to-end verification (register/login, search/filter, booking, cancellation, admin CRUD + add seats) against running Express + Vite + Supabase.
4. Prepare production deployment configuration for Render (backend) and Vercel (frontend), verify CI workflow, capture test reports/screenshots if desired, and finalize assessment submission artifacts.
