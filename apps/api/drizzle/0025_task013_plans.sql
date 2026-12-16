CREATE TYPE "public"."plan_audience" AS ENUM('professional', 'customer');--> statement-breakpoint
CREATE TYPE "public"."plan_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TYPE "public"."subscription_source" AS ENUM('free_default', 'manual_grant', 'promotional_grant');--> statement-breakpoint
CREATE TYPE "public"."subscription_status" AS ENUM('trialing', 'active', 'comped', 'expired', 'cancelled');--> statement-breakpoint
CREATE TABLE "plan_features" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"feature_key" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"numeric_limit" real,
	CONSTRAINT "plan_features_limit_check" CHECK ("plan_features"."numeric_limit" IS NULL OR "plan_features"."numeric_limit" >= 0)
);--> statement-breakpoint
CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"audience" "plan_audience" NOT NULL,
	"status" "plan_status" DEFAULT 'active' NOT NULL
);--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"plan_id" uuid NOT NULL,
	"audience" "plan_audience" NOT NULL,
	"business_id" uuid,
	"status" "subscription_status" NOT NULL,
	"source" "subscription_source" NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"current_period_start" timestamp with time zone NOT NULL,
	"current_period_end" timestamp with time zone NOT NULL,
	"granted_by_user_id" text,
	"grant_reason" text,
	"cancelled_at" timestamp with time zone,
	"cancellation_reason" text,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "subscriptions_business_check" CHECK (("subscriptions"."audience" = 'professional') = ("subscriptions"."business_id" IS NOT NULL)),
	CONSTRAINT "subscriptions_period_check" CHECK ("subscriptions"."starts_at" <= "subscriptions"."current_period_start" AND "subscriptions"."current_period_start" < "subscriptions"."current_period_end")
);--> statement-breakpoint
ALTER TABLE "plan_features" ADD CONSTRAINT "plan_features_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_granted_by_user_id_user_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "plans_id_audience_key" ON "plans" USING btree ("id","audience");--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_fk" FOREIGN KEY ("plan_id","audience") REFERENCES "public"."plans"("id","audience") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "plan_features_key" ON "plan_features" USING btree ("plan_id","feature_key");--> statement-breakpoint
CREATE UNIQUE INDEX "plans_code_audience_key" ON "plans" USING btree ("code","audience");--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_business_live_key" ON "subscriptions" USING btree ("business_id") WHERE "subscriptions"."audience" = 'professional' AND "subscriptions"."status" IN ('trialing', 'active', 'comped');--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_customer_live_key" ON "subscriptions" USING btree ("user_id") WHERE "subscriptions"."audience" = 'customer' AND "subscriptions"."status" IN ('trialing', 'active', 'comped');--> statement-breakpoint
CREATE INDEX "subscriptions_user_idx" ON "subscriptions" USING btree ("user_id");--> statement-breakpoint
INSERT INTO "plans" ("code", "name", "audience") VALUES
  ('free', 'Gratuito', 'professional'),
  ('professional_plus', 'Profissional Plus', 'professional'),
  ('free', 'Gratuito', 'customer'),
  ('customer_pro', 'Cliente Pro', 'customer');--> statement-breakpoint
INSERT INTO "plan_features" ("plan_id", "feature_key", "numeric_limit")
SELECT p."id", f.key, f.value FROM (VALUES
  ('free', 'professional', 'profile_photo_limit', 5::real),
  ('free', 'professional', 'catalog_item_limit', 20::real),
  ('free', 'professional', 'search_ranking_weight', 0::real),
  ('free', 'professional', 'quote_lead_early_access_minutes', 0::real),
  ('free', 'professional', 'monthly_credit_quota', 0::real),
  ('professional_plus', 'professional', 'profile_photo_limit', 30::real),
  ('professional_plus', 'professional', 'catalog_item_limit', 100::real),
  ('professional_plus', 'professional', 'public_profile_page_enabled', NULL::real),
  ('professional_plus', 'professional', 'search_ranking_weight', 0.25::real),
  ('professional_plus', 'professional', 'quote_lead_early_access_minutes', 360::real),
  ('professional_plus', 'professional', 'monthly_credit_quota', 3::real),
  ('free', 'customer', 'monthly_credit_quota', 0::real),
  ('customer_pro', 'customer', 'monthly_credit_quota', 3::real)
) AS f(code, audience, key, value)
JOIN "plans" p ON p."code" = f.code AND p."audience" = f.audience::plan_audience;
