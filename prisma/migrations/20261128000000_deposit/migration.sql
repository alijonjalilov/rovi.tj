-- Личная ссылка клиента на заявку и депозит
ALTER TABLE "Booking" ADD COLUMN "publicToken" TEXT;
UPDATE "Booking" SET "publicToken" = gen_random_uuid()::text WHERE "publicToken" IS NULL;
ALTER TABLE "Booking" ALTER COLUMN "publicToken" SET NOT NULL;
CREATE UNIQUE INDEX "Booking_publicToken_key" ON "Booking"("publicToken");

ALTER TABLE "Booking" ADD COLUMN "depositAmount" INTEGER;
ALTER TABLE "Booking" ADD COLUMN "depositState" TEXT;
ALTER TABLE "Booking" ADD COLUMN "depositRequestedAt" TIMESTAMP(3);
ALTER TABLE "Booking" ADD COLUMN "depositSentAt" TIMESTAMP(3);
ALTER TABLE "Booking" ADD COLUMN "depositPaidAt" TIMESTAMP(3);
ALTER TABLE "Booking" ADD COLUMN "depositRefundedAt" TIMESTAMP(3);
