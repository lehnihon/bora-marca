CREATE TYPE "public"."catalog_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."price_type" AS ENUM('fixed', 'from', 'range', 'on_request');--> statement-breakpoint
CREATE TYPE "public"."service_booking_mode" AS ENUM('scheduled', 'on_demand');--> statement-breakpoint
CREATE TYPE "public"."service_fulfillment_mode" AS ENUM('at_business', 'at_customer', 'online');--> statement-breakpoint
CREATE TABLE "services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"booking_mode" "service_booking_mode" NOT NULL,
	"fulfillment_mode" "service_fulfillment_mode" NOT NULL,
	"price_type" "price_type" NOT NULL,
	"price_min_minor" integer,
	"price_max_minor" integer,
	"currency" text DEFAULT 'BRL' NOT NULL,
	"price_note" text,
	"duration_minutes" integer,
	"buffer_minutes" integer DEFAULT 0 NOT NULL,
	"cancellation_policy_text" text,
	"status" "catalog_status" DEFAULT 'draft' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "services_name_check" CHECK (length(btrim("services"."name")) > 0),
	CONSTRAINT "services_currency_check" CHECK ("services"."currency" = 'BRL'),
	CONSTRAINT "services_price_shape_check" CHECK (("services"."price_type" IN ('fixed', 'from') AND "services"."price_min_minor" IS NOT NULL AND "services"."price_min_minor" > 0 AND "services"."price_max_minor" IS NULL) OR ("services"."price_type" = 'range' AND "services"."price_min_minor" IS NOT NULL AND "services"."price_max_minor" IS NOT NULL AND "services"."price_min_minor" > 0 AND "services"."price_max_minor" >= "services"."price_min_minor") OR ("services"."price_type" = 'on_request' AND "services"."price_min_minor" IS NULL AND "services"."price_max_minor" IS NULL)),
	CONSTRAINT "services_duration_check" CHECK (("services"."duration_minutes" IS NULL OR "services"."duration_minutes" > 0) AND ("services"."booking_mode" <> 'scheduled' OR "services"."duration_minutes" IS NOT NULL)),
	CONSTRAINT "services_buffer_check" CHECK ("services"."buffer_minutes" >= 0)
);
--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "services_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "services_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "services_business_slug_key" ON "services" USING btree ("business_id","slug") WHERE "services"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "services_category_idx" ON "services" USING btree ("category_id");