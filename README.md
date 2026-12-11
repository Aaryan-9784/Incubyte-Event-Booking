# Incubyte Event Ticket Booking System

A full-stack Event Ticket Booking System built for the Incubyte Software Craftsperson Apprenticeship technical assessment.

> **Current Phase**: **Deployed & Verified (Master Prompt 3/3 Complete)**
> - **Live Frontend (Vercel)**: https://incubyte-event-booking.vercel.app
> - **Live Backend API (Render)**: https://incubyte-event-booking.onrender.com/api
> - **GitHub Repository**: https://github.com/Aaryan-9784/Incubyte-Event-Booking

---

## Tech Stack

- **Frontend**: React, TypeScript (strict), Vite, Tailwind CSS v4, React Router DOM, Axios, React Hook Form, Zod, TanStack Query, Lucide React, Vitest + React Testing Library
- **Backend**: Node.js, TypeScript (strict), Express.js, Prisma ORM, Zod, bcrypt, JWT, Helmet, CORS, Express Rate Limit, Jest + Supertest
- **Database**: Managed PostgreSQL on Supabase (accessed exclusively via the Express backend and Prisma ORM)
- **CI/CD & Quality**: GitHub Actions, ESLint (`typescript-eslint` strict type-checked), Prettier, OpenAPI 3.0.3

---

## Implemented Features

- **Authentication & Security**:
  - Registration (`POST /api/auth/register`), Login (`POST /api/auth/login`), Logout (`POST /api/auth/logout`), Session Profile (`GET /api/auth/me`).
  - `bcrypt` password hashing, strict Zod validation blocking role escalation, `HttpOnly` `SameSite` cookies + double-submit `X-CSRF-Token` protection (zero `localStorage` token storage), plus `Authorization: Bearer` support.
- **Event Management**:
  - Public upcoming discovery (`GET /api/events`) with pagination/sorting, multi-filter search (`GET /api/events/search`), and event detail (`GET /api/events/:id`).
  - Admin-only creation (`POST /api/events`), booking-safe updates (`PUT /api/events/:id`), history-protected deletion (`DELETE /api/events/:id`), atomic seat additions (`POST /api/events/:id/add-seats`), and overview metrics (`GET /api/events/admin/stats`).
- **Transaction-Safe Booking Engine**:
  - Atomic ticket booking (`POST /api/events/:id/book`) using PostgreSQL `prisma.$transaction` + conditional `UPDATE ... WHERE available_seats >= tickets AND event_date_time > now`, server-side `Decimal` total calculation, and price snapshots.
  - Personal booking history (`GET /api/bookings/me`) and transactional cancellation with seat restoration (`POST /api/bookings/:id/cancel`).
- **Frontend Application**:
  - Design system tokens & reusable components (`Button`, `Input`, `Select`, `Badge`, `Card`, `Modal`, `ConfirmationDialog`, `Pagination`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `ToastContainer`).
  - Public `/events`, `/events/:id`, `/login`, `/register`; authenticated `/my-bookings`; admin-protected `/admin`, `/admin/events`, `/admin/events/new`, `/admin/events/:id/edit`.

---

## Quick Start

Detailed environment, migration, seeding, and testing instructions are in [docs/SETUP_AND_TESTING.md](docs/SETUP_AND_TESTING.md) and [docs/TESTING_GUIDE.md](docs/TESTING_GUIDE.md).

1. **Configure environment files** (never commit `.env` files):
   - Copy `backend/.env.example` to `backend/.env` and fill in Supabase `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, and dev seed credentials.
   - Copy `backend/.env.test.example` to `backend/.env.test` with an isolated `TEST_DATABASE_URL`.
   - Copy `frontend/.env.example` to `frontend/.env`.
2. **Install dependencies & generate Prisma Client**:
   - `cd backend && npm install && npx prisma generate`
   - `cd frontend && npm install`
3. **Run database migrations & seed** (once Supabase PostgreSQL credentials are configured):
   - `cd backend && npx prisma migrate dev --name init_core_schema`
   - Apply `backend/prisma/sql/01_check_constraints.sql`
   - `cd backend && npm run prisma:seed`
4. **Run locally**:
   - Backend: `cd backend && npm run dev` (`http://localhost:5000`)
   - Frontend: `cd frontend && npm run dev` (`http://localhost:5173`)
5. **Run automated tests**:
   - Backend unit & Supertest suites: `cd backend && npm run test:unit`
   - Backend PostgreSQL integration & concurrency suites: `cd backend && npm run test:integration`
   - Frontend Vitest suites: `cd frontend && npm test`

---

## Documentation

- [API Documentation](docs/API_DOCUMENTATION.md) & [OpenAPI Spec](docs/openapi.yaml)
- [API Contract](docs/API_CONTRACT.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Architecture Decisions (ADRs)](docs/ARCHITECTURE_DECISIONS.md)
- [Database & Concurrency Design](docs/DATABASE_DESIGN.md)
- [Environment & Setup Guide](docs/SETUP_AND_TESTING.md)
- [Testing Guide](docs/TESTING_GUIDE.md)
- [Project Context (Handoff for Master Prompt 3)](docs/PROJECT_CONTEXT.md)
- [Implementation Status Checklist](docs/IMPLEMENTATION_STATUS.md)

---

## My AI Usage

### AI Tools Used
- **Google Antigravity** (AI coding assistant agent)

### How AI Tools Were Used
- Inspected the existing foundation, schema, tests, and configurations before implementing Master Prompt 2 modules.
- Applied Red-Green-Refactor TDD across backend Event Management, Transaction-Safe Booking Engine, and `HttpOnly` Cookie + CSRF authentication.
- Built the full React SPA (design system, TanStack Query hooks, React Hook Form + Zod forms, Admin Dashboard, and Vitest + React Testing Library suites) and OpenAPI 3.0.3 documentation.
- Preserved complete, unedited AI session transcripts inside `prompts/` and attached `Co-authored-by` trailers on all AI-assisted commits.

### Reflection on Impact
AI assistance accelerated consistent layering across repositories, services, validators, React Query hooks, and accessible UI components while enabling thorough edge-case test coverage. Careful review and automated Vitest/ESLint verification caught real defects before completion (such as ensuring `Input`/`Select` generate deterministic `useId()` bindings for label accessibility and avoiding nested interactive elements inside navigation links).

### Preserved Conversation History
Complete, unedited exported AI chat logs are stored in `prompts/`.
