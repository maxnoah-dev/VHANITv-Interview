-- Migration: Extend Courier model with full registration workflow fields + CourierOtp entity
-- Created: 2026-06-10

-- Step 1: Create CourierStatus enum type
DO $$ BEGIN
    CREATE TYPE "CourierStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Step 2: Alter couriers table
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "external_id" UUID DEFAULT gen_random_uuid();
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "full_name" TEXT NOT NULL DEFAULT '';
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "email" TEXT;
ALTER TABLE "couriers" RENAME COLUMN "name" TO "full_name_temp";

UPDATE "couriers" SET "full_name" = COALESCE("full_name_temp", '');
ALTER TABLE "couriers" DROP COLUMN IF EXISTS "full_name_temp";

ALTER TABLE "couriers" ALTER COLUMN "full_name" DROP DEFAULT;
ALTER TABLE "couriers" ALTER COLUMN "full_name" TYPE TEXT;

ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "approval_status" "CourierStatus" NOT NULL DEFAULT 'PENDING';
UPDATE "couriers" SET "approval_status" = 'PENDING';
ALTER TABLE "couriers" ALTER COLUMN "approval_status" DROP DEFAULT;

ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "rejection_reason" TEXT;
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "approved_at" TIMESTAMP(3);
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "approved_by" INTEGER;
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "rejected_at" TIMESTAMP(3);
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "rejected_by" INTEGER;
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "is_online" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "license_plate" TEXT;
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "city" TEXT;
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "district" TEXT;
ALTER TABLE "couriers" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP(3);

ALTER TABLE "couriers" ADD CONSTRAINT "couriers_external_id_key" UNIQUE ("external_id");
ALTER TABLE "couriers" ADD CONSTRAINT "couriers_phone_key" UNIQUE ("phone");
ALTER TABLE "couriers" ADD CONSTRAINT "couriers_email_key" UNIQUE ("email");

CREATE INDEX IF NOT EXISTS "couriers_approval_status_idx" ON "couriers" ("approval_status");
CREATE INDEX IF NOT EXISTS "couriers_city_district_idx" ON "couriers" ("city", "district");

-- Step 3: Create courier_otps table
CREATE TABLE IF NOT EXISTS "courier_otps" (
    "id" SERIAL PRIMARY KEY,
    "phone" TEXT NOT NULL,
    "otp_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "courier_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "courier_otps_courier_id_fkey" FOREIGN KEY ("courier_id") REFERENCES "couriers"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "courier_otps_phone_idx" ON "courier_otps" ("phone");
