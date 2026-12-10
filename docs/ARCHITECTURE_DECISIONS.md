# Architecture Decisions Log

## ADR-001: Express Backend Exclusive Access to Supabase PostgreSQL
- **Decision**: Supabase acts strictly as managed PostgreSQL; all auth, RBAC, validation, and transactions live in Express + Prisma.
- **Rationale**: Keeps business invariants (pricing calculation, seat bounds, booking ownership) strictly server-controlled and testable via Jest/Supertest.

## ADR-002: HttpOnly SameSite Cookies + Double-Submit Memory CSRF Token
- **Decision**: Auth tokens are set in `HttpOnly` cookies (`SameSite=Lax` locally, `SameSite=None; Secure` in production) and never stored in `localStorage`. A random `csrf_token` is paired in an `HttpOnly` cookie and returned in auth JSON payloads for in-memory `X-CSRF-Token` headers on mutating cookie requests, while `Authorization: Bearer` continues to work for API clients.
- **Rationale**: Prevents XSS token exfiltration from `localStorage`, supports cross-origin Vercel + Render deployment where `document.cookie` cannot read backend-domain cookies, and defends cookie mutations against CSRF.

## ADR-003: Atomic Conditional SQL Updates Inside `prisma.$transaction`
- **Decision**: Ticket booking executes `UPDATE events SET available_seats = available_seats - $tickets WHERE id = $id AND available_seats >= $tickets AND event_date_time > $now RETURNING ...` inside `prisma.$transaction`, followed by `Booking` creation. Cancellation executes `UPDATE bookings SET status = 'CANCELLED' WHERE id = $id AND user_id = $userId AND status = 'CONFIRMED' RETURNING ...` before incrementing `available_seats`.
- **Rationale**: Eliminates read-modify-write race conditions (TOCTOU) under concurrent requests without fragile application-level locks.

## ADR-004: Fixed-Point Decimal Pricing & Snapshot Preservation
- **Decision**: Prices use PostgreSQL `DECIMAL(10,2)` / `DECIMAL(12,2)` and Prisma `Decimal` arithmetic (`unitPrice.mul(tickets)`), serialized as fixed 2-decimal strings (`"1000.00"`).
- **Rationale**: Avoids IEEE-754 floating-point rounding drift and protects historical booking totals if an admin edits an event's price later.

## ADR-005: Restrict Deletion of Events With Booking History
- **Decision**: Events with any booking records (confirmed or cancelled) reject `DELETE /api/events/:id` with `409 EVENT_HAS_BOOKINGS`, enforced by both service validation and `ON DELETE RESTRICT` foreign keys.
- **Rationale**: Preserves financial and user booking audit trails.
