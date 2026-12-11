# Automated Test & Build Verification Report

**Execution Timestamp**: `2026-12-12` (`02:08 IST` / `20:38 UTC (2026-12-11 UTC)`)  
**Repository**: `incubyte-event-booking` (`main` branch + local pre-commit Razorpay & public UI upgrades)

---

## 1. Environment & Tool Versions

- **Operating System**: Windows (`win32`, `x64`)
- **Node.js**: `v24.19.0`
- **npm**: `11.17.0`
- **Prisma CLI / Client**: `6.19.3`
- **Backend TypeScript**: `5.9.3`
- **Jest**: `29.7.0`
- **Vitest**: `3.2.7`
- **Machine-Readable Reports**:
  - [Backend Unit Test JSON](backend-unit-results.json)
  - [Backend Integration Test JSON](backend-integration-results.json)
  - [Frontend Vitest JSON](frontend-test-results.json)

---

## 2. Commands Executed (Clean Install Verification)

### Backend (`backend/`)

- `npm ci --include=dev`
- `npx prisma generate`
- `npm run format:check` (`prettier --check . --config ../.prettierrc --ignore-path ../.prettierignore`)
- `npm run typecheck` (`tsc --noEmit`)
- `npm run lint` (`eslint .`)
- `npm run build` (`prisma generate && tsc -p tsconfig.build.json`)
- `npx jest tests/unit --json --outputFile="../test-report/backend-unit-results.json"`
- `npx jest tests/integration --runInBand --json --outputFile="../test-report/backend-integration-results.json"`

### Frontend (`frontend/`)

- `npm ci`
- `npm run format:check` (`prettier --check . --config ../.prettierrc --ignore-path ../.prettierignore`)
- `npm run typecheck` (`tsc -b --noEmit`)
- `npm run lint` (`eslint .`)
- `npm run build` (`tsc -b && vite build`)
- `npx vitest run --reporter=default --reporter=json --outputFile="../test-report/frontend-test-results.json"`

---

## 3. Backend Unit & HTTP Route Test Results

- **Status**: **PASSED** (`13` suites passed / `13` total, `91` tests passed / `91` total, `0` failed, `0` skipped, `0` pending)
- **Duration**: `4.827 s`

| Test Suite                                   | Status | Passed | Failed | Scope Covered                                                                                                                     |
| -------------------------------------------- | ------ | -----: | -----: | --------------------------------------------------------------------------------------------------------------------------------- |
| `backend/tests/unit/auth.routes.test.ts`     | PASSED |     22 |      0 | Register, login, forgot/reset password, `/me`, RBAC guards, `HttpOnly` cookie + CSRF enforcement, CORS origin checks              |
| `backend/tests/unit/event.service.test.ts`   | PASSED |     13 |      0 | Event creation, duplicate code prevention, date/price/seat validation, search filtering, updates, safe delete, add seats          |
| `backend/tests/unit/booking.service.test.ts` | PASSED |     13 |      0 | Atomic booking, decimal price, Razorpay order validation/conflict, concurrency race, ownership & cancellation restoration         |
| `backend/tests/unit/auth.service.test.ts`    | PASSED |      9 |      0 | Registration normalization, hashing, duplicate email, login credential verification, profile, hashed reset tokens                 |
| `backend/tests/unit/cors.test.ts`            | PASSED |      6 |      0 | Vercel/localhost CORS headers across `200`, `401`, `403`, `500`, `OPTIONS` preflight, credentials, and `FRONTEND_URL` parsing     |
| `backend/tests/unit/booking.routes.test.ts`  | PASSED |      5 |      0 | HTTP booking flow, invalid ticket inputs, booked-event delete rejection, Razorpay config/order/HMAC-SHA256 verification & replay  |
| `backend/tests/unit/env.test.ts`             | PASSED |      5 |      0 | Auto-enabling `?pgbouncer=true`, `sslmode=require`, `connect_timeout=15`, origin parsing, placeholder `JWT_SECRET` & URI check    |
| `backend/tests/unit/event.routes.test.ts`    | PASSED |      4 |      0 | Admin event endpoints, USER `403` guard, public listing/search/detail endpoints                                                   |
| `backend/tests/unit/health.routes.test.ts`   | PASSED |      3 |      0 | Distinguishes `/api/health` DB readiness (`200` connected vs `503 DATABASE_UNAVAILABLE`) from `/api/health/live` process liveness |
| `backend/tests/unit/mailer.test.ts`          | PASSED |      3 |      0 | Nodemailer SMTP HTML/text reset email dispatch, error containment, and dev/prod LoggingMailer fallback                            |
| `backend/tests/unit/razorpay.test.ts`        | PASSED |      3 |      0 | RazorpayGateway unconfigured safety, HMAC-SHA256 timing-safe verification, and Basic-auth order REST request construction         |
| `backend/tests/unit/jwt.test.ts`             | PASSED |      3 |      0 | JWT signing, tamper rejection, expired token (`TOKEN_EXPIRED`) handling                                                           |
| `backend/tests/unit/password.test.ts`        | PASSED |      2 |      0 | `bcrypt` hashing and password verification                                                                                        |

---

## 4. Backend PostgreSQL Integration & Concurrency Test Results

- **Status**: **PASSED** (`2` suites passed / `2` total, `7` tests passed / `7` total, `0` failed, `0` skipped, `0` pending)
- **Duration**: `35.152 s`
- **Target Schema**: Isolated PostgreSQL schema `event_booking_test` verified by `assertSafeTestDatabase()` before every `deleteMany()`.

| Test Suite                                                    | Status | Passed | Failed | Scope Covered                                                                                                                     |
| ------------------------------------------------------------- | ------ | -----: | -----: | --------------------------------------------------------------------------------------------------------------------------------- |
| `backend/tests/integration/event-booking.integration.test.ts` | PASSED |      4 |      0 | Concurrent booking zero-oversell (`[201, 409]`), concurrent cancel, TX rollback, seat/delete guards, Razorpay payment persistence |
| `backend/tests/integration/auth.integration.test.ts`          | PASSED |      3 |      0 | PostgreSQL user persistence, duplicate email `409`, `/api/auth/me`, ADMIN/USER RBAC, hashed password reset lifecycle              |

---

## 5. Frontend Test Results (Vitest + React Testing Library)

- **Status**: **PASSED** (`5` test files passed / `5` total, `28` tests passed / `28` total, `0` failed, `0` skipped, `0` pending)
- **Duration**: `7.33 s`

| Test File                                      | Status | Passed | Failed | Scope Covered                                                                                                                                                                    |
| ---------------------------------------------- | ------ | -----: | -----: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontend/src/tests/App.test.tsx`              | PASSED |     10 |      0 | Public landing page at `/` (hero search, category pills, featured events, benefits, How It Works, CTA), `/about`, `/events`, `/my-bookings`, return-to-booking auth, logout->`/` |
| `frontend/src/tests/EventsAndBooking.test.tsx` | PASSED |      6 |      0 | Search filters, sorting (`date`, `price`, `name`), sold-out states, direct booking + Razorpay checkout flow, cancel confirmation, error/empty states                             |
| `frontend/src/tests/AdminPages.test.tsx`       | PASSED |      5 |      0 | Admin stats, event creation validation, edit/add-seats/delete confirmation, preserving `eventDateTime` on started-event edits                                                    |
| `frontend/src/tests/apiClient.test.ts`         | PASSED |      3 |      0 | `resolveApiBaseUrl` localhost fallback and automatic `/api` suffix normalization                                                                                                 |
| `frontend/src/tests/AuthPages.test.tsx`        | PASSED |      4 |      0 | Registration password match validation, login submit & server error, Forgot Password flow, Reset Password validation & submit                                                    |

---

## 6. TypeScript, Lint, Formatting & Build Verification

| Workspace | Check            | Command                | Result | Details                                                                                      |
| --------- | ---------------- | ---------------------- | ------ | -------------------------------------------------------------------------------------------- |
| Backend   | Clean Install    | `npm ci --include=dev` | PASSED | Installed cleanly from `package-lock.json` (`569` audited packages)                          |
| Backend   | Formatting       | `npm run format:check` | PASSED | All matched files follow Prettier style                                                      |
| Backend   | TypeScript       | `npm run typecheck`    | PASSED | `tsc --noEmit` exited `0` (after `npx prisma generate`)                                      |
| Backend   | ESLint           | `npm run lint`         | PASSED | `eslint .` exited `0`                                                                        |
| Backend   | Production Build | `npm run build`        | PASSED | `prisma generate` (`v6.19.3`) + `tsc -p tsconfig.build.json` exited `0`                      |
| Frontend  | Clean Install    | `npm ci`               | PASSED | Installed cleanly from `package-lock.json` (`328` audited packages)                          |
| Frontend  | Formatting       | `npm run format:check` | PASSED | All matched files follow Prettier style                                                      |
| Frontend  | TypeScript       | `npm run typecheck`    | PASSED | `tsc -b --noEmit` exited `0`                                                                 |
| Frontend  | ESLint           | `npm run lint`         | PASSED | `eslint .` exited `0`                                                                        |
| Frontend  | Production Build | `npm run build`        | PASSED | `vite build` (`1783` modules transformed -> split chunks, largest JS `201.34 kB`) exited `0` |

---

## 7. Failed, Skipped & Pending Tests

- **Failed Tests**: `0`
- **Skipped Tests**: `0`
- **Pending Tests**: `0`

---

## 8. Final Verification Summary & Known Limitations

- **All Automated Suites Green**: **20 / 20 test suites/files** (**126 / 126 individual tests**: `91` backend unit/HTTP route tests, `7` PostgreSQL integration/concurrency tests, `28` frontend Vitest/RTL tests) passed cleanly with **0 failures**, **0 skipped**, and **0 warnings/errors** across Prettier, strict TypeScript, ESLint, and production builds.
- **Honest Verification Scope Note**: Additive migration `20261212020000_add_booking_payment_fields` is applied on both Supabase `public` and `event_booking_test`. Live deployment (`https://incubyte-event-booking.vercel.app` & `https://incubyte-event-booking.onrender.com`) was verified at earlier commit `dfd3a80`; local upgraded build & tests are verified pending approved push + setting `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` on Render if live Razorpay checkout is desired. Interactive browser screenshot capture (`screenshots/`) remains pending manual capture by the user.
