CREATE TYPE "public"."credit_action_type" AS ENUM('quote_request', 'promotion_publish');--> statement-breakpoint
CREATE TYPE "public"."credit_grant_status" AS ENUM('active', 'revoked');--> statement-breakpoint
CREATE TYPE "public"."credit_source" AS ENUM('free_initial', 'level_up', 'paid_monthly', 'admin_adjustment');--> statement-breakpoint
CREATE TABLE "credit_consumptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"grant_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"action_type" "credit_action_type" NOT NULL,
	"service_request_id" uuid,
	"promotion_post_id" uuid,
	"quantity" integer DEFAULT 1 NOT NULL,
	"consumed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_consumptions_quantity_check" CHECK ("credit_consumptions"."quantity" = 1),
	CONSTRAINT "credit_consumptions_action_check" CHECK (("credit_consumptions"."action_type" = 'quote_request' AND "credit_consumptions"."service_request_id" IS NOT NULL AND "credit_consumptions"."promotion_post_id" IS NULL)
        OR ("credit_consumptions"."action_type" = 'promotion_publish' AND "credit_consumptions"."promotion_post_id" IS NOT NULL AND "credit_consumptions"."service_request_id" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "credit_grants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"source" "credit_source" NOT NULL,
	"level_id" uuid,
	"reference_subscription_id" uuid,
	"period_start" timestamp with time zone,
	"period_end" timestamp with time zone,
	"quantity" integer NOT NULL,
	"consumed_quantity" integer DEFAULT 0 NOT NULL,
	"status" "credit_grant_status" DEFAULT 'active' NOT NULL,
	"granted_by_user_id" text,
	"reason" text,
	"source_event_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_grants_quantity_check" CHECK ("credit_grants"."quantity" >= 0 AND "credit_grants"."consumed_quantity" >= 0 AND "credit_grants"."consumed_quantity" <= "credit_grants"."quantity"),
	CONSTRAINT "credit_grants_level_check" CHECK (("credit_grants"."source" = 'level_up') = ("credit_grants"."level_id" IS NOT NULL)),
	CONSTRAINT "credit_grants_period_check" CHECK (("credit_grants"."source" = 'paid_monthly') = ("credit_grants"."period_start" IS NOT NULL AND "credit_grants"."period_end" IS NOT NULL)),
	CONSTRAINT "credit_grants_admin_check" CHECK ("credit_grants"."source" <> 'admin_adjustment' OR ("credit_grants"."granted_by_user_id" IS NOT NULL AND "credit_grants"."reason" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "credit_consumptions" ADD CONSTRAINT "credit_consumptions_grant_id_credit_grants_id_fk" FOREIGN KEY ("grant_id") REFERENCES "public"."credit_grants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_consumptions" ADD CONSTRAINT "credit_consumptions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_consumptions" ADD CONSTRAINT "credit_consumptions_service_request_id_service_requests_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_grants" ADD CONSTRAINT "credit_grants_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_grants" ADD CONSTRAINT "credit_grants_level_id_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_grants" ADD CONSTRAINT "credit_grants_reference_subscription_id_subscriptions_id_fk" FOREIGN KEY ("reference_subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_grants" ADD CONSTRAINT "credit_grants_granted_by_user_id_user_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "credit_consumptions_request_key" ON "credit_consumptions" USING btree ("service_request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "credit_consumptions_promotion_key" ON "credit_consumptions" USING btree ("promotion_post_id");--> statement-breakpoint
CREATE INDEX "credit_consumptions_user_idx" ON "credit_consumptions" USING btree ("user_id","consumed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "credit_grants_source_key" ON "credit_grants" USING btree ("user_id","source_event_key");