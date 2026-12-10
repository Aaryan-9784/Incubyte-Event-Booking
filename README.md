# Incubyte Event Ticket Booking System

A production-oriented full-stack Event Ticket Booking System built for the Incubyte Software Craftsperson Apprenticeship technical assessment.

> **Current Phase**: Master Prompt 1/3 — Project Foundation, Monorepo Architecture, Prisma Database Design, TDD Testing Setup, and Authentication/Authorization Module.

---

## Tech Stack

- **Frontend**: React, TypeScript (strict), Vite, Tailwind CSS v4, React Router DOM, Axios, React Hook Form, Zod, TanStack Query, Lucide React, Vitest + React Testing Library
- **Backend**: Node.js, TypeScript (strict), Express.js, Prisma ORM, Zod, bcrypt, JSON Web Tokens (JWT), Helmet, CORS, Express Rate Limit, Jest + Supertest
- **Database**: Managed PostgreSQL on Supabase (accessed exclusively via the Express backend and Prisma ORM)
- **CI/CD & Quality**: GitHub Actions, ESLint (`typescript-eslint` strict type-checked), Prettier

---

## Project Structure

```text
incubyte-event-booking/
├── frontend/                  # React + Vite + TypeScript SPA (scaffolded in Prompt 1)
├── backend/                   # Express + TypeScript + Prisma REST API
│   ├── prisma/                # PostgreSQL schema (User, Event, Booking)
│   ├── src/
│   │   ├── config/            # Validated env config, Prisma client, structured logger
│   │   ├── controllers/       # Thin HTTP request/response handlers
│   │   ├── errors/            # Typed AppError hierarchy
│   │   ├── middleware/        # Auth, RBAC, Zod validation, request logging, error handling
│   │   ├── repositories/      # Data access interfaces and Prisma implementations
│   │   ├── routes/            # Express route definitions
│   │   ├── services/          # Business logic and domain rules
│   │   ├── types/             # Explicit TypeScript interfaces and Express augmentations
│   │   ├── utils/             # Password hashing, JWT helpers, email normalization, envelopes
│   │   ├── validators/        # Zod request validation schemas
│   │   ├── app.ts             # Express app factory (testable without socket binding)
│   │   └── server.ts          # Process startup and graceful shutdown
│   └── tests/
│       ├── fixtures/          # Deterministic test data fixtures
│       ├── helpers/           # Test env setup and in-memory repository helpers
│       ├── integration/       # PostgreSQL-backed integration tests (requires TEST_DATABASE_URL)
│       └── unit/              # Fast unit and Supertest HTTP contract tests
├── docs/                      # Architecture, DB design, API contract, setup & handoff docs
├── prompts/                   # Complete, unedited AI session conversation histories
└── .github/workflows/         # GitHub Actions CI pipeline
```

---

## Quick Start

Detailed environment, migration, and testing instructions are available in [docs/SETUP_AND_TESTING.md](docs/SETUP_AND_TESTING.md).

1. **Configure environment files** (never commit `.env` files):
   - Copy `backend/.env.example` to `backend/.env` and fill in Supabase `DATABASE_URL`, `DIRECT_URL`, and `JWT_SECRET`.
   - Copy `backend/.env.test.example` to `backend/.env.test` with an isolated `TEST_DATABASE_URL`.
   - Copy `frontend/.env.example` to `frontend/.env`.
2. **Install dependencies**:
   - `cd backend && npm install && npx prisma generate`
   - `cd frontend && npm install`
3. **Run database migrations** (once Supabase PostgreSQL credentials are configured):
   - `cd backend && npx prisma migrate dev --name init_core_schema`
4. **Run automated checks & tests**:
   - Backend unit + Supertest HTTP suite: `cd backend && npm run test:unit`
   - Backend integration suite (requires `TEST_DATABASE_URL`): `cd backend && npm run test:integration`
   - Frontend smoke test: `cd frontend && npm test`

---

## Documentation

- [System Architecture](docs/ARCHITECTURE.md)
- [Database & Concurrency Design](docs/DATABASE_DESIGN.md)
- [API Contract](docs/API_CONTRACT.md)
- [Environment, Setup & Testing Guide](docs/SETUP_AND_TESTING.md)
- [Project Context (Handoff for Master Prompt 2)](docs/PROJECT_CONTEXT.md)
- [Implementation Status Checklist](docs/IMPLEMENTATION_STATUS.md)

---

## My AI Usage

### AI Tools Used
- **Google Antigravity** (AI coding assistant agent)

### How AI Tools Were Used
- Inspected workspace environment and toolchain prerequisites before writing code.
- Designed the monorepo directory layout, strict TypeScript/ESLint/Prettier configurations, and GitHub Actions CI pipeline.
- Designed the PostgreSQL relational schema (`User`, `Event`, `Booking`), concurrency/transaction strategy documentation, and API contract.
- Guided a strict Red-Green-Refactor TDD workflow for the authentication and role-based authorization foundation (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, JWT verification, and RBAC guards).
- Preserved complete, unedited AI session transcripts inside `prompts/` and applied `Co-authored-by` trailers on commits assisted by AI.

### Reflection on Impact
Using an AI agent accelerated boilerplate setup, configuration consistency across frontend and backend, and edge-case checklist coverage (such as strict Zod schemas to block role escalation during public registration and separating PgBouncer runtime URLs from direct migration URLs). Every architectural boundary, schema constraint, and test case was reviewed step-by-step rather than accepted blindly, ensuring the codebase stays clear, maintainable, and ready for Master Prompts 2 and 3.

### Preserved Conversation History
Complete, unedited exported AI chat logs are stored in `prompts/`.
