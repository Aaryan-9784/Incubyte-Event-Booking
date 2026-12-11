-- AlterTable
ALTER TABLE "bookings"
  ADD COLUMN "payment_provider" VARCHAR(32) NOT NULL DEFAULT 'DIRECT',
  ADD COLUMN "razorpay_order_id" VARCHAR(64),
  ADD COLUMN "razorpay_payment_id" VARCHAR(64),
  ADD COLUMN "payment_status" VARCHAR(32) NOT NULL DEFAULT 'CONFIRMED';

-- CreateIndex
CREATE UNIQUE INDEX "bookings_razorpay_order_id_key" ON "bookings"("razorpay_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_razorpay_payment_id_key" ON "bookings"("razorpay_payment_id");
