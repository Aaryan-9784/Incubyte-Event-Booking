# Incubyte Event Ticket Booking System

A full-stack, transaction-safe Event Ticket Booking System built for the **Incubyte Software Craftsperson Apprenticeship** technical assessment using strict Test-Driven Development (TDD), layered Clean Architecture, and SOLID principles.

> **Live Deployments & Submission Links**
>
> - **Live Frontend (Vercel)**: https://incubyte-event-booking.vercel.app
> - **Live Backend Health Check (Render)**: https://incubyte-event-booking.onrender.com/api/health
> - **Live Backend API Base URL**: https://incubyte-event-booking.onrender.com/api
> - **Automated Test Report**: [test-report/TEST_REPORT.md](test-report/TEST_REPORT.md)
> - **AI Prompt History**: [prompts/](prompts/)

---

## Core Features

### Authentication & Role-Based Security

- Public registration (`POST /api/auth/register`), login (`POST /api/auth/login`), logout (`POST /api/auth/logout`), and profile verification (`GET /api/auth/me`).
- Email normalization, `bcrypt` password hashing, and `.strict()` Zod schemas preventing public role escalation (`ADMIN` cannot be self-assigned).
- Dual-mode authentication: `HttpOnly`, `SameSite` cookies (`access_token` + `csrf_token`) with double-submit `X-CSRF-Token` validation for browser clients (zero `localStorage` token persistence) plus `Authorization: Bearer` support for API clients.
- `Helmet` security headers (`Cross-Origin-Resource-Policy: cross-origin`), allowlisted CORS with `credentials: true`, centralized error handling, and `express-rate-limit`.

### Event Discovery & Admin Management

- **Public Discovery**: Paginated, sorted upcoming events (`GET /api/events`) excluding started events, database-level filtered search (`GET /api/events/search` by name, venue, category, date range, price range, availability), and event detail view (`GET /api/events/:id`).
- **Admin Controls (`ADMIN` only)**: Create events (`POST /api/events` with unique `eventCode`), booking-preserving edits (`PUT /api/events/:id` using PostgreSQL `FOR UPDATE` row locking inside `$transaction`), history-safe deletion (`DELETE /api/events/:id` blocking events with existing bookings), atomic seat additions (`POST /api/events/:id/add-seats`), and dashboard metrics (`GET /api/events/admin/stats`).

### Transaction-Safe Booking Engine & Razorpay Checkout

- **Atomic Booking (`POST /api/events/:id/book`)**: Executes an atomic conditional SQL `UPDATE ... WHERE available_seats >= tickets AND event_date_time > now` inside `prisma.$transaction`, preventing overselling under concurrent requests.
- **Razorpay Payment Gateway (`GET /api/payments/razorpay/config`, `POST /api/events/:id/book/razorpay-order`, `POST /api/events/:id/book/razorpay-verify`)**: Pre-flight seat validation, server-computed INR paise order creation, timing-safe HMAC-SHA256 `razorpay_signature` verification, idempotent replay protection, and atomic seat deduction on verified payments.
- **Server Authority**: Ticket price snapshot (`ticketPriceAtBooking`) and `totalPrice` (`Prisma.Decimal`) are calculated on the backend—never trusted from client input.
- **Booking History & Cancellation (`GET /api/bookings/me`, `POST /api/bookings/:id/cancel`)**: Preserves `CONFIRMED` and `CANCELLED` records, enforces booking ownership and pre-start timing, prevents duplicate concurrent cancellations, and atomically restores seats.

---

## Architecture Overview

Monorepo layout separating the Express REST API (`backend/`) and React SPA (`frontend/`):

```text
Request -> Express Route -> Auth/RBAC Middleware -> Zod Validator
        -> Thin Controller -> Service (Business Rules)
        -> Repository -> Prisma ORM -> Supabase PostgreSQL
```

Detailed architectural notes are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/ARCHITECTURE_DECISIONS.md](docs/ARCHITECTURE_DECISIONS.md), and [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md).

---

## Technology Stack

- **Frontend**: React `18`, TypeScript (strict), Vite `6`, Tailwind CSS `v4`, React Router DOM `7`, Axios, React Hook Form, Zod, TanStack Query `5`, Lucide React, Vitest + React Testing Library
- **Backend**: Node.js `v24`, TypeScript (strict), Express `4`, Prisma ORM `6`, Zod, `bcrypt`, `jsonwebtoken`, Helmet, CORS, `express-rate-limit`, Jest + Supertest
- **Database**: Managed PostgreSQL on Supabase (`public` schema for production/dev; isolated `event_booking_test` schema enforced by `assertSafeTestDatabase()` for integration tests)
- **CI/CD & Deployment**: GitHub Actions (`.github/workflows/ci.yml`), Render (backend Web Service), Vercel (frontend SPA)

---

## Local Setup, Environment & Migrations

Detailed instructions and production Render/Vercel deployment steps live in [docs/SETUP_AND_TESTING.md](docs/SETUP_AND_TESTING.md).

1. **Configure Environment Files** _(use `.env.example` templates only; never commit `.env` files)_:
   - Copy `backend/.env.example` to `backend/.env` and configure `DATABASE_URL` (Supabase Transaction Pooler `:6543?pgbouncer=true&sslmode=require`), `DIRECT_URL` (Supabase Session Pooler `:5432?sslmode=require`), `JWT_SECRET` (>= 32 chars), `PORT`, `FRONTEND_URL`, and seed variables.
   - Copy `backend/.env.test.example` to `backend/.env.test` pointing `TEST_DATABASE_URL`, `DATABASE_URL`, and `DIRECT_URL` to `?schema=event_booking_test`.
   - Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_BASE_URL=http://localhost:5000/api`).

2. **Install Dependencies & Generate Prisma Client**:

   ```bash
   cd backend && npm ci && npx prisma generate
   cd ../frontend && npm ci
   ```

3. **Apply Database Migrations & Seed**:

   ```bash
   cd backend
   npx prisma migrate deploy
   npm run prisma:seed
   ```

   _(Ensure PostgreSQL check constraints in `backend/prisma/sql/01_check_constraints.sql` are present; both `public` and `event_booking_test` include `20261210164929_init_core_schema` and all 6 `CHECK` constraints.)_

4. **Run Locally**:
   - Backend API (`http://localhost:5000`): `cd backend && npm run dev`
   - Frontend SPA (`http://localhost:5173`): `cd frontend && npm run dev`

---

## API Documentation

- Interactive specification: [docs/openapi.yaml](docs/openapi.yaml)
- Endpoint reference & response envelopes: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- Full contract specifications: [docs/API_CONTRACT.md](docs/API_CONTRACT.md)

---

## Testing & TDD Workflow

Every core module followed Red-Green-Refactor TDD, visible across the chronological `test:` -> `feat:` -> `fix:` Git commit history. Full execution results and machine-readable JSON outputs are in [test-report/TEST_REPORT.md](test-report/TEST_REPORT.md).

```bash
# Backend verification (backend/)
npx prisma generate
npm run format:check
npm run typecheck
npm run lint
npm run build
npm run test:unit          # 13 suites, 91 unit & Supertest HTTP tests
npm run test:integration   # 2 suites, 7 PostgreSQL concurrency, rollback & auth tests

# Frontend verification (frontend/)
npm run format:check
npm run typecheck
npm run lint
npm run build
npm test                   # 5 test files, 28 Vitest + React Testing Library tests
```

---

## Screenshots

Application UI flows are deployed live at https://incubyte-event-booking.vercel.app. Target screenshots directory: `screenshots/` _(pending manual browser capture because Chrome remote debugging was unavailable in the build environment—no synthetic mockups are committed)_:

| Screen                 | Target Path                                 | Route           | Description                                                  |
| ---------------------- | ------------------------------------------- | --------------- | ------------------------------------------------------------ |
| Login                  | `screenshots/01-login.png`                  | `/login`        | Split-screen Maroon + White sign-in experience               |
| Registration           | `screenshots/02-register.png`               | `/register`     | User registration form with validation                       |
| Events Dashboard       | `screenshots/03-events-dashboard.png`       | `/events`       | Upcoming events grid with search, filters, and sort dropdown |
| Event Details          | `screenshots/04-event-details.png`          | `/events/:id`   | Event breakdown, seat availability, and quantity selector    |
| Booking Confirmation   | `screenshots/05-booking-confirmation.png`   | `/events/:id`   | Confirmation toast and updated remaining seats after booking |
| My Bookings            | `screenshots/06-my-bookings.png`            | `/my-bookings`  | Personal booking history with Cancel Booking confirmation    |
| Admin Dashboard        | `screenshots/07-admin-dashboard.png`        | `/admin`        | Overview KPIs (events, seats, confirmed bookings)            |
| Admin Event Management | `screenshots/08-admin-event-management.png` | `/admin/events` | Create/Edit event forms, Add Seats dialog, and Delete guard  |

---

## Documentation Index

- [Submission Checklist & Evidence](docs/SUBMISSION_CHECKLIST.md)
- [Automated Test Report](test-report/TEST_REPORT.md)
- [API Documentation](docs/API_DOCUMENTATION.md) & [OpenAPI 3.0.3 Spec](docs/openapi.yaml)
- [API Contract](docs/API_CONTRACT.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Architecture Decisions (ADRs)](docs/ARCHITECTURE_DECISIONS.md)
- [Database & Concurrency Design](docs/DATABASE_DESIGN.md)
- [Setup & Deployment Guide](docs/SETUP_AND_TESTING.md)
- [Testing Guide](docs/TESTING_GUIDE.md)

---

## My AI Usage

### AI Tools Used

- **Google Antigravity** (AI software engineering assistant)

### How AI Tools Were Used

- **Foundation & Planning**: Designed the layered TypeScript monorepo (`Routes -> Middleware -> Validators -> Controllers -> Services -> Repositories -> Prisma -> PostgreSQL`), Prisma schema with relational constraints, and OpenAPI contract.
- **Test-Driven Implementation**: Wrote failing Jest/Supertest unit, route, and PostgreSQL concurrency tests prior to implementing Event Management, Transaction-Safe Ticket Booking, Cancellation, and `HttpOnly` Cookie + double-submit `X-CSRF-Token` authentication.
- **Frontend Engineering & Hardening**: Built the React/Tailwind SPA, TanStack Query hooks, React Hook Form + Zod forms, Admin Dashboard, Vitest + React Testing Library test suites, and Render/Vercel production CORS, PgBouncer (`?pgbouncer=true&connect_timeout=15`), and `.env` validation safeguards.
- **Traceability**: Attached `Co-authored-by: Google Antigravity <antigravity@users.noreply.github.com>` trailers across commits and archived verbatim conversation logs in [prompts/](prompts/).

### Reflection on Impact

AI assistance accelerated boilerplate creation across layered modules, schema validators, and comprehensive test matrices while keeping architectural separation strict. Reviewing AI output carefully and running real automated checks caught important production issues—including PostgreSQL row locking inside `PUT /api/events/:id`, PgBouncer prepared-statement errors on transaction pooler port `6543`, missing `connect_timeout` defaults across regions, Cross-Origin-Resource-Policy & CORS preflight ordering on Render, and preserving `eventDateTime` when editing already-started events.

### Preserved Conversation History

Complete exported AI chat history logs (with credentials and local user-profile paths redacted only) are preserved in [prompts/](prompts/).
