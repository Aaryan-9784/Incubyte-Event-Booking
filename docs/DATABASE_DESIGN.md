# Database & Transaction Concurrency Design

## 1. Relational Schema Overview

The PostgreSQL database (managed via Supabase and Prisma ORM) models three core entities:

```text
users (1) ────────< (N) bookings (N) >──────── (1) events
```

### Entities & Columns

1. **`users`**
   - `id` (`UUID`, Primary Key, default `gen_random_uuid()` via Prisma `uuid()`)
   - `name` (`VARCHAR(120)`, not null)
   - `email` (`VARCHAR(255)`, unique, not null — normalized lowercase & trimmed in service layer)
   - `password_hash` (`VARCHAR(255)`, not null — bcrypt digest, never returned in API responses)
   - `role` (`UserRole` enum: `USER` | `ADMIN`, default `USER`)
   - `created_at` / `updated_at` (`TIMESTAMPTZ(6)`)

2. **`events`**
   - `id` (`UUID`, Primary Key)
   - `event_code` (`VARCHAR(50)`, unique, not null)
   - `name` (`VARCHAR(200)`, not null)
   - `description` (`TEXT`, not null)
   - `venue` (`VARCHAR(200)`, not null)
   - `category` (`EventCategory` enum: `CONFERENCE`, `CONCERT`, `WORKSHOP`, `SEMINAR`, `SPORTS`, `THEATER`, `NETWORKING`, `OTHER`)
   - `event_date_time` (`TIMESTAMPTZ(6)`, not null — stored in UTC)
   - `ticket_price` (`DECIMAL(10, 2)`, not null)
   - `total_seats` (`INTEGER`, not null)
   - `available_seats` (`INTEGER`, not null)
   - `created_at` / `updated_at` (`TIMESTAMPTZ(6)`)

3. **`bookings`**
   - `id` (`UUID`, Primary Key)
   - `user_id` (`UUID`, FK -> `users.id`, `ON DELETE RESTRICT`)
   - `event_id` (`UUID`, FK -> `events.id`, `ON DELETE RESTRICT`)
   - `tickets` (`INTEGER`, not null)
   - `ticket_price_at_booking` (`DECIMAL(10, 2)`, not null — price snapshot at booking time)
   - `total_price` (`DECIMAL(12, 2)`, not null — computed strictly on backend)
   - `status` (`BookingStatus` enum: `CONFIRMED` | `CANCELLED`, default `CONFIRMED`)
   - `booked_at` / `updated_at` (`TIMESTAMPTZ(6)`)

---

## 2. Key Design Decisions & Rationale

1. **UUID Primary Keys**: Avoid sequential integer enumeration on public URLs (`/api/events/:id`, `/api/bookings/:id`) and simplify distributed generation.
2. **Fixed-Point Monetary Types (`DECIMAL(10,2)` / `DECIMAL(12,2)`)**: IEEE-754 floating-point numbers (`Float`) introduce rounding drift in financial totals (`0.1 + 0.2 !== 0.3`). All monetary columns use PostgreSQL `NUMERIC`/`DECIMAL` and Prisma `Decimal` arithmetic (`ticketPrice.mul(tickets)`).
3. **Price Snapshot (`ticket_price_at_booking`)**: If an admin updates an event's `ticket_price` later, existing bookings retain the exact price charged when booked.
4. **Timezone-Safe Timestamps (`TIMESTAMPTZ`)**: `event_date_time` is stored in UTC (`timestamptz(6)`) and validated as ISO-8601 UTC/offset timestamps so booking/cancellation cutoffs are unambiguous regardless of server or client timezone.
5. **Soft Status for Cancellations (`CONFIRMED` / `CANCELLED`)**: Cancelled bookings are retained for auditability and user booking history rather than deleted.
6. **`ON DELETE RESTRICT` Foreign Keys**: Prevents accidental deletion of users or events that already have booking records.
7. **Indexes**:
   - `events(event_date_time)` and `events(category, event_date_time)` optimize upcoming event discovery and category filtering.
   - `events(name)` assists title filtering.
   - `bookings(user_id, booked_at)` optimizes `GET /api/bookings/me`.
   - `bookings(event_id, status)` optimizes active booking checks during event edits/deletions.
8. **Database-Level `CHECK` Constraints (planned in initial SQL migration)**:
   - `events`: `ticket_price >= 0`, `total_seats > 0`, `available_seats >= 0`, `available_seats <= total_seats`.
   - `bookings`: `tickets > 0`, `ticket_price_at_booking >= 0`, `total_price >= 0`.

---

## 3. Supabase & Prisma Connection Configuration

Supabase exposes two connection endpoints:
- **Transaction Pooler (`DATABASE_URL`, port `6543`)**: Used by the Express runtime with `?pgbouncer=true&sslmode=require` so Prisma disables incompatible prepared statements in transaction-pooling mode.
- **Direct Connection (`DIRECT_URL`, port `5432`)**: Used by `prisma migrate dev` / `prisma migrate deploy` for DDL migrations and advisory locks, which cannot run reliably over PgBouncer transaction pooling.

---

## 4. Concurrency & Transaction Strategy (For Master Prompt 2 Implementation)

### A. Ticket Booking (`POST /api/events/:id/book`)
To guarantee zero overselling under concurrent requests (e.g., 2 available seats, two simultaneous requests for 2 tickets each):

1. Execute inside `prisma.$transaction(async (tx) => { ... })`.
2. Perform an **atomic conditional update** (or `SELECT ... FOR UPDATE` row lock on the target `events` row):
   - Option A (Atomic conditional SQL/update):
     ```sql
     UPDATE events
     SET available_seats = available_seats - $tickets,
         updated_at = NOW()
     WHERE id = $eventId
       AND event_date_time > NOW()
       AND available_seats >= $tickets
     RETURNING id, ticket_price, available_seats;
     ```
   - Why this is safe under PostgreSQL `READ COMMITTED`: PostgreSQL acquires a row-level `FOR UPDATE` lock on the matching `events` row during `UPDATE`. Concurrent transactions targeting the same event serialize on that row lock; the second transaction re-evaluates the `WHERE available_seats >= $tickets` predicate against the committed row state from the first transaction and updates `0` rows when seats are exhausted.
3. If `0` rows are updated, inspect whether the event does not exist (`404`), has already started (`400`/`409`), or has insufficient seats (`409 Conflict` with remaining count), and throw a typed error causing full rollback.
4. Compute `totalPrice = Decimal(ticketPrice).mul(tickets)` on the backend and insert the `CONFIRMED` booking inside the same transaction.

### B. Booking Cancellation (`POST /api/bookings/:id/cancel`)
1. Execute inside `prisma.$transaction(async (tx) => { ... })`.
2. Lock the booking and event rows deterministically (`SELECT ... FOR UPDATE` or lock `events` row / `bookings` row in consistent order: `bookings` -> `events`, or `events` first to avoid deadlocks with booking/seat-addition flows).
   - **Deadlock Prevention Rule**: Any multi-row transaction touching both `events` and `bookings` acquires the `events` row lock before mutating `bookings`, or locks `bookings` then `events` consistently across all endpoints. Wait: in `book`, `UPDATE events` locks `events` then `INSERT bookings`; in `cancel`, if we lock `bookings` first and `events` second while `book` only inserts new `bookings` rows, they do not conflict on existing booking rows, and locking `events` first or performing conditional `UPDATE bookings SET status = 'CANCELLED' WHERE id = $id AND user_id = $userId AND status = 'CONFIRMED'` followed by `UPDATE events SET available_seats = available_seats + $tickets` guarantees idempotent single-cancellation even under double-click race conditions!
3. Verify inside the transaction:
   - Booking exists (`404` otherwise).
   - `booking.userId === authenticatedUser.id` (`403` otherwise).
   - `booking.status === 'CONFIRMED'` (`409` if already `CANCELLED`).
   - `event.eventDateTime > NOW()` (`409`/`400` if event already started).
4. Atomically transition `status -> CANCELLED` (guarded by `WHERE status = 'CONFIRMED'`) and increment `events.available_seats` by `booking.tickets`.
