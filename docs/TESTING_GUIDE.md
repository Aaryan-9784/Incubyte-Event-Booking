# Testing Guide — Incubyte Event Ticket Booking System

## 1. Test Pyramid & Strategy

1. **Backend Unit & HTTP Contract Suites (`backend/tests/unit/`)**:
   - Use Jest + Supertest + `ts-jest` with in-memory repository doubles implementing the exact repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`).
   - Verify business rules, Zod validation, JWT signing/expiry, `bcrypt` hashing, role-based access control, `HttpOnly` cookie + CSRF enforcement, event filtering/seat preservation, and atomic booking/cancellation rules without requiring an external PostgreSQL database.
2. **Backend PostgreSQL Integration & Concurrency Suites (`backend/tests/integration/`)**:
   - Execute against a dedicated isolated PostgreSQL test database (`TEST_DATABASE_URL`).
   - Verify Prisma persistence, unique constraints, and real simultaneous `Promise.all` race-condition tests (2 concurrent requests competing for 2 remaining seats; concurrent cancellation attempts).
3. **Frontend Component & Flow Suites (`frontend/src/tests/`)**:
   - Execute with Vitest + React Testing Library + `@testing-library/jest-dom`.
   - Verify form validation, protected routes, admin role restriction, event filtering/sold-out states, ticket quantity calculation, booking confirmation, cancellation confirmation dialog, and admin event creation.

---

## 2. Running Tests

### Backend Unit & Supertest Suites
```bash
cd backend
npm run test:unit
```

### Backend PostgreSQL Integration & Concurrency Suites
Requires `backend/.env.test` with an isolated `TEST_DATABASE_URL`:
```bash
cd backend
npm run test:integration
```

### Frontend Vitest Suites
```bash
cd frontend
npm test
```

### Full Quality Gates
```bash
cd backend && npm run typecheck && npm run lint && npm run format:check && npm run build
cd frontend && npm run typecheck && npm run lint && npm run format:check && npm test && npm run build
```
