# Project Context — Master Prompt 1 Handoff

This document preserves the exact architectural decisions, dependency versions, implemented modules, and pending prerequisites so **Master Prompt 2** can continue without changing the foundation.

---

## 1. Repository & Stack Baseline

- **Workspace Root**: `e:\Internship\incubyte-event-booking`
- **Git Branch**: `main`
- **Runtime**: Node.js `v24.19.0`, npm `11.17.0`
- **Database Provider**: Supabase Managed PostgreSQL (accessed exclusively through the Express backend and Prisma ORM — no Supabase Auth, auto-generated REST APIs, client-side DB access, or Edge Functions).

### Installed Dependency Versions (Verified)

#### Backend (`backend/package.json`)
- **Runtime**: `express@4.22.3`, `@prisma/client@6.19.3`, `bcrypt@5.1.1`, `jsonwebtoken@9.0.3`, `zod@3.25.76`, `helmet@8.3.1`, `cors@2.8.6`, `express-rate-limit@7.5.1`, `dotenv@16.6.1`
- **Dev & Test**: `typescript@5.9.3`, `prisma@6.19.3`, `tsx@4.23.15`, `jest@29.7.0`, `ts-jest@29.4.15`, `supertest@7.3.2`, `eslint@9.39.5`, `typescript-eslint@8.75.0`, `prettier@3.10.2`

#### Frontend (`frontend/package.json`)
- **Runtime**: `react@18.3.1`, `react-dom@18.3.1`, `react-router-dom@7.18.7`, `axios@1.22.0`, `react-hook-form@7.93.0`, `@hookform/resolvers@4.1.3`, `zod@3.25.76`, `@tanstack/react-query@5.108.7`, `lucide-react@0.487.0`
- **Dev & Test**: `vite@6.4.6`, `@vitejs/plugin-react@4.7.0`, `tailwindcss@4.3.5`, `@tailwindcss/vite@4.3.5`, `vitest@3.2.7`, `@testing-library/react@16.3.3`, `@testing-library/jest-dom@6.9.1`, `@testing-library/user-event@14.6.15`, `jsdom@26.1.0`, `typescript@5.9.3`, `eslint@9.39.5`, `prettier@3.10.2`

---

## 2. Key Architectural & Design Decisions Preserved

1. **Layered Backend Pipeline**:
   `Route -> Middleware (Auth / RBAC / Zod validateRequest) -> Controller (thin, asyncHandler) -> Service -> Repository -> Prisma -> PostgreSQL`
2. **Testable Dependency Injection (`createApp`)**:
   - `backend/src/app.ts` exports `createApp(deps?: AppDependencies)` separately from `backend/src/server.ts`.
   - `AuthService` depends on `IUserRepository`, `IPasswordHasher`, and `ITokenService`. Unit and Supertest HTTP tests inject `InMemoryUserRepository` so business rules and HTTP contracts execute fast without requiring a live PostgreSQL instance, while production injects `PrismaUserRepository`.
3. **Standard JSON Response Envelopes**:
   - Success: `{ success: true, message?: string, data: unknown }` via `sendSuccess()` (`src/utils/apiResponse.ts`).
   - Error: `{ success: false, error: { code: string, message: string, details?: ErrorDetail[] } }` via `errorHandler` (`src/middleware/errorHandler.ts`) and `AppError` subclasses (`src/errors/AppError.ts`).
4. **Security Baseline**:
   - Strict Zod `.strict()` schemas reject unknown fields (blocking role escalation attempts like `role: "ADMIN"` on `/api/auth/register`).
   - `AuthService.register` also explicitly assigns `role: 'USER'` regardless of input.
   - `toSafeUser()` strips `passwordHash` from all API responses.
   - Email normalization (`trim().toLowerCase()`) occurs before uniqueness checks and persistence.
   - `helmet`, origin-restricted `cors`, `express-rate-limit` (`limit` option), and `express.json({ limit: '100kb' })` are active.
5. **Database Schema (`backend/prisma/schema.prisma`)**:
   - Core models defined: `User` (`USER`, `ADMIN`), `Event` (`EventCategory` enum, `Decimal(10, 2)` price, `Timestamptz(6)`), `Booking` (`CONFIRMED`, `CANCELLED`, `Decimal(10,2)` snapshot + `Decimal(12,2)` totalPrice, `onDelete: Restrict`).
   - `prisma validate` and `prisma generate` (`@prisma/client@6.19.3`) succeeded offline.
   - Database-level `CHECK` constraints (e.g. `available_seats >= 0 AND available_seats <= total_seats`) and `prisma migrate dev` SQL migrations are ready to be generated as soon as Supabase `DATABASE_URL` and `DIRECT_URL` are supplied.
6. **Frontend Scaffold Boundary**:
   - Only scaffold, routing shell (`AppRouter.tsx`), Axios client (`apiClient.ts`), TanStack Query provider (`App.tsx`), Tailwind CSS v4, and Vitest smoke test exist in Prompt 1. No frontend business pages or auth forms were built yet.

---

## 3. Implemented Endpoints (Prompt 1)

- `GET /api/health` — Public operational health check
- `POST /api/auth/register` — Public registration (creates `USER`, normalizes email, hashes password with `bcrypt`, returns safe user + JWT)
- `POST /api/auth/login` — Public login (verifies `bcrypt` hash, returns safe user + JWT)
- `GET /api/auth/me` — Authenticated user profile (`Bearer` JWT validated + user lookup via `authenticate` middleware)
- RBAC middleware `authorizeRoles(...roles)` implemented and verified via Supertest (`USER` receives `403`, `ADMIN` receives `201`, unauthenticated receives `401`).

---

## 4. Environment Variables Required Before DB Migration & Integration Tests

User deferred providing Supabase credentials until later. Before running `prisma migrate dev` or `npm run test:integration`:
1. Create `backend/.env` from `backend/.env.example` with real `DATABASE_URL`, `DIRECT_URL`, and a 32+ char `JWT_SECRET`.
2. Create `backend/.env.test` from `backend/.env.test.example` with an isolated `TEST_DATABASE_URL` (separate database or dedicated PostgreSQL test schema) so `tests/integration/auth.integration.test.ts` never touches dev/prod data.

---

## 5. Exact Next Steps for Master Prompt 2

1. Populate `backend/.env` and `backend/.env.test` with Supabase PostgreSQL URLs, run `npx prisma migrate dev --name init_core_schema`, add PostgreSQL `CHECK` constraints migration (`available_seats >= 0 AND available_seats <= total_seats`, `ticket_price >= 0`, `tickets > 0`), and run `npm run test:integration`.
2. Using strict Red-Green-Refactor TDD, implement Event management endpoints (`POST /api/events`, `GET /api/events`, `GET /api/events/search`, `PUT /api/events/:id`, `DELETE /api/events/:id`).
3. Using strict Red-Green-Refactor TDD and PostgreSQL transactions (`prisma.$transaction` + atomic conditional updates / row locks), implement Booking & Seat endpoints (`POST /api/events/:id/book`, `POST /api/events/:id/add-seats`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`), including concurrency tests verifying zero overselling.
4. Build frontend auth, event discovery/search, booking, and admin management UI modules.
