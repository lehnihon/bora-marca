ALTER TABLE "claim_verifications" ALTER COLUMN "channel" SET DATA TYPE text;--> statement-breakpoint
-- SMS saiu do produto (ADR 0017). Só há dados locais/sintéticos; a conversão evita que a migration falhe.
UPDATE "claim_verifications" SET "channel" = 'whatsapp' WHERE "channel" = 'sms';--> statement-breakpoint
DROP TYPE "public"."verification_channel";--> statement-breakpoint
CREATE TYPE "public"."verification_channel" AS ENUM('whatsapp', 'corporate_email');--> statement-breakpoint
ALTER TABLE "claim_verifications" ALTER COLUMN "channel" SET DATA TYPE "public"."verification_channel" USING "channel"::"public"."verification_channel";