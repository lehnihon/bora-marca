CREATE TYPE "public"."promotion_kind" AS ENUM('service', 'product', 'custom');--> statement-breakpoint
CREATE TYPE "public"."promotion_post_status" AS ENUM('draft', 'active', 'paused', 'ended', 'expired', 'removed');--> statement-breakpoint
CREATE TYPE "public"."promotion_report_reason" AS ENUM('spam', 'misleading_offer', 'prohibited_content', 'personal_data', 'other');--> statement-breakpoint
CREATE TYPE "public"."promotion_report_status" AS ENUM('open', 'under_review', 'resolved', 'dismissed');--> statement-breakpoint
CREATE TABLE "promotion_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"city_id" uuid NOT NULL,
	"created_by_user_id" text NOT NULL,
	"promotion_kind" "promotion_kind" NOT NULL,
	"service_id" uuid,
	"product_id" uuid,
	"category_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"offer_terms" text,
	"status" "promotion_post_status" NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	"paused_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"removed_at" timestamp with time zone,
	"removal_reason" text,
	"removed_by_user_id" text,
	"moderation_hold" boolean DEFAULT false NOT NULL,
	"idempotency_key" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "promotion_posts_period_check" CHECK ("promotion_posts"."ends_at" > "promotion_posts"."starts_at" AND "promotion_posts"."ends_at" <= "promotion_posts"."starts_at" + interval '30 days'),
	CONSTRAINT "promotion_posts_link_check" CHECK (("promotion_posts"."promotion_kind" = 'service' AND "promotion_posts"."service_id" IS NOT NULL AND "promotion_posts"."product_id" IS NULL)
        OR ("promotion_posts"."promotion_kind" = 'product' AND "promotion_posts"."product_id" IS NOT NULL AND "promotion_posts"."service_id" IS NULL)
        OR ("promotion_posts"."promotion_kind" = 'custom' AND "promotion_posts"."service_id" IS NULL AND "promotion_posts"."product_id" IS NULL)),
	CONSTRAINT "promotion_posts_removal_check" CHECK ("promotion_posts"."status" <> 'removed' OR ("promotion_posts"."removal_reason" IS NOT NULL AND "promotion_posts"."removed_by_user_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "promotion_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"promotion_post_id" uuid NOT NULL,
	"reporter_user_id" text NOT NULL,
	"reason" "promotion_report_reason" NOT NULL,
	"details" text,
	"status" "promotion_report_status" DEFAULT 'open' NOT NULL,
	"resolution_notes" text,
	"reviewed_by_user_id" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "promotion_posts" ADD CONSTRAINT "promotion_posts_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_posts" ADD CONSTRAINT "promotion_posts_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_posts" ADD CONSTRAINT "promotion_posts_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_posts" ADD CONSTRAINT "promotion_posts_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_posts" ADD CONSTRAINT "promotion_posts_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_posts" ADD CONSTRAINT "promotion_posts_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_posts" ADD CONSTRAINT "promotion_posts_removed_by_user_id_user_id_fk" FOREIGN KEY ("removed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_reports" ADD CONSTRAINT "promotion_reports_promotion_post_id_promotion_posts_id_fk" FOREIGN KEY ("promotion_post_id") REFERENCES "public"."promotion_posts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_reports" ADD CONSTRAINT "promotion_reports_reporter_user_id_user_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_reports" ADD CONSTRAINT "promotion_reports_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "promotion_posts_idempotency_key" ON "promotion_posts" USING btree ("created_by_user_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "promotion_posts_business_idx" ON "promotion_posts" USING btree ("business_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "promotion_posts_home_idx" ON "promotion_posts" USING btree ("city_id","status","ends_at");--> statement-breakpoint
CREATE UNIQUE INDEX "promotion_reports_open_key" ON "promotion_reports" USING btree ("promotion_post_id","reporter_user_id") WHERE "promotion_reports"."status" IN ('open', 'under_review');--> statement-breakpoint
CREATE INDEX "promotion_reports_status_idx" ON "promotion_reports" USING btree ("status","created_at");--> statement-breakpoint
ALTER TABLE "credit_consumptions" ADD CONSTRAINT "credit_consumptions_promotion_post_id_promotion_posts_id_fk" FOREIGN KEY ("promotion_post_id") REFERENCES "public"."promotion_posts"("id") ON DELETE restrict ON UPDATE no action;