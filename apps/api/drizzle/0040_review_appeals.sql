CREATE TYPE "public"."review_appeal_decision" AS ENUM('restored', 'upheld');--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "appeal_reason" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "appealed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "appeal_decision" "review_appeal_decision";--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "appeal_decision_reason" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "appeal_decided_at" timestamp with time zone;