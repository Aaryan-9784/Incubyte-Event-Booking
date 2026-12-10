# System Architecture — Incubyte Event Ticket Booking System

## 1. Architectural Overview

This repository is structured as a clean monorepo separating the React frontend and the Express/TypeScript REST API backend:

```text
incubyte-event-booking/
├── frontend/                 # React + TypeScript + Vite SPA
├── backend/                  # Node.js + Express + TypeScript + Prisma REST API
├── docs/                     # Architecture, database, API contract, and handoff docs
├── prompts/                  # Complete, unedited AI session transcripts
└── .github/workflows/        # CI automation (typecheck, lint, format, unit tests, build)
```

Supabase serves strictly as the managed PostgreSQL database provider. Authentication, role-based authorization, business logic, input validation, and database transactions live exclusively inside the Express backend.

---

## 2. Backend Layered Architecture

The backend enforces strict separation of concerns through a unidirectional request pipeline:

```text
HTTP Request
  │
  ▼
Express Route (src/routes/)
  │  Defines HTTP method, path, and middleware chain
  ▼
Middleware (src/middleware/)
  │  Security headers, CORS, rate limiting, JWT auth, RBAC role guards, request logging
  ▼
Validator (src/validators/)
  │  Zod schemas validating params, query strings, and request bodies at the boundary
  ▼
Controller (src/controllers/)
  │  Translates validated HTTP requests into service calls and returns standard JSON responses
  ▼
Service (src/services/)
  │  Pure business logic, domain rules, password/token orchestration, transaction coordination
  ▼
Repository (src/repositories/)
  │  Persistence abstraction wrapping Prisma queries and PostgreSQL transactions
  ▼
Prisma Client -> PostgreSQL (Supabase)
```

### Module Responsibilities

| Layer | Directory | Responsibility | Prohibited Actions |
| --- | --- | --- | --- |
| **Config** | `src/config/` | Validated environment variables, database client lifecycle, logger configuration | Business rules or request handling |
| **Errors** | `src/errors/` | Typed `AppError` hierarchy (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `InsufficientSeatsError`) | Direct Express `res.json()` calls |
| **Middleware** | `src/middleware/` | `authenticate`, `authorizeRoles`, `validateRequest`, `requestLogger`, `errorHandler`, `notFoundHandler` | Database business queries outside user identity verification |
| **Validators** | `src/validators/` | Zod schemas and inferred request DTO types | Database access |
| **Controllers** | `src/controllers/` | Extract validated input, invoke service, format HTTP response | Business logic, direct Prisma queries, try/catch boilerplate when delegated cleanly |
| **Services** | `src/services/` | Domain rules, password hashing/verification, JWT signing, atomic booking rules | Direct `req`/`res` Express dependency |
| **Repositories** | `src/repositories/` | Prisma queries, unique/foreign-key access, transactional operations | HTTP status codes or Express concepts |
| **Utils** | `src/utils/` | Shared pure helpers (bcrypt password helper, JWT helper, email normalization, standard response builder) | State mutation across requests |

---

## 3. SOLID Principles Applied Pragmatically

- **Single Responsibility (SRP)**: Controllers only adapt HTTP to services; services enforce domain rules; repositories encapsulate Prisma persistence; validators guard untrusted inputs.
- **Open/Closed (OCP)**: Error handling maps any subclass of `AppError` uniformly in the global error handler without modifying central middleware for every new domain error.
- **Dependency Inversion (DIP)**: Services depend on TypeScript repository/utility interfaces (`IUserRepository`, `IPasswordHasher`, `ITokenService`) so unit tests can substitute fast in-memory/mock implementations while production injects Prisma/bcrypt/JWT implementations.
- **Interface Segregation (ISP)**: Repository interfaces expose focused methods (`findByEmail`, `findById`, `create`) rather than bloated generic CRUD surfaces.

---

## 4. Security & Reliability Baseline

- **Transport & Headers**: `helmet` sets secure HTTP headers; `cors` restricts origins to configured `FRONTEND_URL`; `express-rate-limit` mitigates brute-force attacks on auth and API endpoints.
- **Input Boundary Validation**: Every incoming body, query, and route parameter is parsed via Zod with unknown fields stripped or rejected cleanly.
- **Authentication**: Passwords hashed with `bcrypt` (cost factor 12 in non-test environments, lower configurable cost in unit tests if needed, never plaintext); stateless JWT access tokens signed with `JWT_SECRET` and bounded by `JWT_EXPIRES_IN`.
- **Privilege Escalation Prevention**: Public registration (`POST /api/auth/register`) explicitly forces `role = USER` and rejects/ignores any client-supplied role escalation attempt.
- **Error Hygiene**: Production error responses omit internal stack traces and Prisma internals, exposing only safe error codes and messages.

---

## 5. Frontend Architecture Baseline (Scaffold Only in Prompt 1)

The frontend scaffold in `frontend/` establishes:
- React + TypeScript strict mode + Vite + Tailwind CSS v4
- `react-router-dom` routing shell (`src/routes/AppRouter.tsx`)
- `@tanstack/react-query` client provider (`src/App.tsx`)
- Typed Axios client (`src/services/apiClient.ts`) and shared API envelope types (`src/types/api.ts`)
- Vitest + React Testing Library + `@testing-library/jest-dom` smoke test setup

Frontend authentication flows, event discovery views, booking flows, and admin management screens will be implemented in Master Prompts 2 and 3 without changing this baseline structure.
