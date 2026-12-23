CREATE TYPE "public"."account_type" AS ENUM('customer', 'professional');--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "account_type" "account_type" DEFAULT 'customer' NOT NULL;--> statement-breakpoint
-- Quem já administra ou atende um negócio passa a ser conta de profissional.
UPDATE "user_profiles" SET "account_type" = 'professional'
WHERE "user_id" IN (SELECT "user_id" FROM "business_members" WHERE "status" = 'active');
