CREATE TYPE "public"."quote_status" AS ENUM('sent', 'accepted', 'rejected', 'withdrawn', 'expired', 'superseded');--> statement-breakpoint
CREATE TYPE "public"."request_urgency" AS ENUM('flexible', 'standard', 'urgent');--> statement-breakpoint
CREATE TYPE "public"."service_request_context" AS ENUM('general', 'home_service', 'ride_like');--> statement-breakpoint
CREATE TYPE "public"."service_request_status" AS ENUM('submitted', 'viewed', 'quoted', 'accepted', 'in_progress', 'completed', 'declined', 'cancelled', 'expired');--> statement-breakpoint
CREATE TABLE "quote_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quote_id" uuid NOT NULL,
	"from_status" "quote_status",
	"to_status" "quote_status" NOT NULL,
	"changed_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_request_id" uuid NOT NULL,
	"business_id" uuid NOT NULL,
	"created_by_user_id" text NOT NULL,
	"quote_version" integer NOT NULL,
	"amount_minor" integer NOT NULL,
	"currency" text DEFAULT 'BRL' NOT NULL,
	"description" text NOT NULL,
	"conditions_text" text,
	"travel_terms_text" text,
	"estimated_duration_minutes" integer,
	"proposed_starts_at" timestamp with time zone,
	"valid_until" timestamp with time zone NOT NULL,
	"status" "quote_status" DEFAULT 'sent' NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quotes_amount_check" CHECK ("quotes"."amount_minor" >= 0)
);
--> statement-breakpoint
CREATE TABLE "service_request_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_request_id" uuid NOT NULL,
	"from_status" "service_request_status",
	"to_status" "service_request_status" NOT NULL,
	"changed_by_user_id" text,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_id" uuid NOT NULL,
	"customer_user_id" text NOT NULL,
	"business_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"service_id" uuid,
	"description" text NOT NULL,
	"urgency" "request_urgency" NOT NULL,
	"context_type" "service_request_context" NOT NULL,
	"service_address_snapshot" jsonb,
	"destination_address_snapshot" jsonb,
	"preferred_date" text,
	"preferred_timezone" text NOT NULL,
	"status" "service_request_status" DEFAULT 'submitted' NOT NULL,
	"accepted_quote_id" uuid,
	"payment_method" "direct_payment_method",
	"payment_status" "direct_payment_status" DEFAULT 'pending' NOT NULL,
	"on_the_way_at" timestamp with time zone,
	"arrived_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	"status_reason" text,
	"dispute_reason" text,
	"dispute_opened_by_user_id" text,
	"dispute_opened_at" timestamp with time zone,
	"business_name_snapshot" text NOT NULL,
	"category_name_snapshot" text NOT NULL,
	"service_name_snapshot" text,
	"customer_name_snapshot" text NOT NULL,
	"customer_phone_e164_snapshot" text,
	"idempotency_key" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_requests_accepted_check" CHECK ("service_requests"."status" NOT IN ('accepted', 'in_progress', 'completed') OR "service_requests"."accepted_quote_id" IS NOT NULL),
	CONSTRAINT "service_requests_address_check" CHECK ("service_requests"."context_type" = 'general' OR "service_requests"."service_address_snapshot" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "quote_status_history" ADD CONSTRAINT "quote_status_history_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_status_history" ADD CONSTRAINT "quote_status_history_changed_by_user_id_user_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_service_request_id_service_requests_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_status_history" ADD CONSTRAINT "service_request_status_history_service_request_id_service_requests_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_status_history" ADD CONSTRAINT "service_request_status_history_changed_by_user_id_user_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_customer_user_id_user_id_fk" FOREIGN KEY ("customer_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_dispute_opened_by_user_id_user_id_fk" FOREIGN KEY ("dispute_opened_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "quotes_version_key" ON "quotes" USING btree ("service_request_id","business_id","quote_version");--> statement-breakpoint
CREATE UNIQUE INDEX "quotes_idempotency_key" ON "quotes" USING btree ("service_request_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "quotes_accepted_key" ON "quotes" USING btree ("service_request_id") WHERE "quotes"."status" = 'accepted';--> statement-breakpoint
CREATE UNIQUE INDEX "service_requests_idempotency_key" ON "service_requests" USING btree ("customer_user_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "service_requests_customer_idx" ON "service_requests" USING btree ("customer_user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "service_requests_business_idx" ON "service_requests" USING btree ("business_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "service_requests_expiry_idx" ON "service_requests" USING btree ("expires_at") WHERE "service_requests"."status" IN ('submitted', 'viewed', 'quoted');