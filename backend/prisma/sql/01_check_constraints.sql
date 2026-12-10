-- Database-level CHECK constraints to guarantee data integrity even outside application logic.
-- Apply alongside the initial Prisma migration once Supabase PostgreSQL credentials are configured.

ALTER TABLE events
  ADD CONSTRAINT chk_events_ticket_price_non_negative CHECK (ticket_price >= 0),
  ADD CONSTRAINT chk_events_total_seats_positive CHECK (total_seats > 0),
  ADD CONSTRAINT chk_events_available_seats_bounds CHECK (available_seats >= 0 AND available_seats <= total_seats);

ALTER TABLE bookings
  ADD CONSTRAINT chk_bookings_tickets_positive CHECK (tickets > 0),
  ADD CONSTRAINT chk_bookings_unit_price_non_negative CHECK (ticket_price_at_booking >= 0),
  ADD CONSTRAINT chk_bookings_total_price_non_negative CHECK (total_price >= 0);
