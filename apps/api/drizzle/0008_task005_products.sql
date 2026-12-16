CREATE TYPE "public"."product_fulfillment_mode" AS ENUM('pickup', 'delivery', 'both');--> statement-breakpoint
CREATE TYPE "public"."product_kind" AS ENUM('product', 'preorder');--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"product_kind" "product_kind" NOT NULL,
	"fulfillment_mode" "product_fulfillment_mode" NOT NULL,
	"price_type" "price_type" NOT NULL,
	"price_min_minor" integer,
	"price_max_minor" integer,
	"currency" text DEFAULT 'BRL' NOT NULL,
	"price_note" text,
	"is_available" boolean DEFAULT true NOT NULL,
	"preparation_minutes" integer DEFAULT 0 NOT NULL,
	"minimum_lead_time_minutes" integer DEFAULT 0 NOT NULL,
	"order_cutoff_local_time" time,
	"daily_capacity" integer,
	"status" "catalog_status" DEFAULT 'draft' NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_name_check" CHECK (length(btrim("products"."name")) > 0),
	CONSTRAINT "products_currency_check" CHECK ("products"."currency" = 'BRL'),
	CONSTRAINT "products_price_shape_check" CHECK (("products"."price_type" IN ('fixed', 'from') AND "products"."price_min_minor" IS NOT NULL AND "products"."price_min_minor" > 0 AND "products"."price_max_minor" IS NULL) OR ("products"."price_type" = 'range' AND "products"."price_min_minor" IS NOT NULL AND "products"."price_max_minor" IS NOT NULL AND "products"."price_min_minor" > 0 AND "products"."price_max_minor" >= "products"."price_min_minor") OR ("products"."price_type" = 'on_request' AND "products"."price_min_minor" IS NULL AND "products"."price_max_minor" IS NULL)),
	CONSTRAINT "products_lead_time_check" CHECK ("products"."preparation_minutes" >= 0 AND "products"."minimum_lead_time_minutes" >= 0 AND ("products"."product_kind" <> 'preorder' OR "products"."minimum_lead_time_minutes" > 0)),
	CONSTRAINT "products_capacity_check" CHECK ("products"."daily_capacity" IS NULL OR "products"."daily_capacity" > 0)
);
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "products_business_slug_key" ON "products" USING btree ("business_id","slug") WHERE "products"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "products_category_idx" ON "products" USING btree ("category_id");