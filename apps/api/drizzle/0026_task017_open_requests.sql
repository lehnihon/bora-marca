CREATE TYPE "public"."service_request_invitation_status" AS ENUM('invited', 'viewed', 'quoted', 'declined', 'expired', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."service_request_mode" AS ENUM('direct', 'open_category');--> statement-breakpoint
CREATE TABLE "business_lead_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"is_enabled" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_request_invitation_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"invitation_id" uuid NOT NULL,
	"from_status" "service_request_invitation_status",
	"to_status" "service_request_invitation_status" NOT NULL,
	"changed_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_request_invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_request_id" uuid NOT NULL,
	"business_id" uuid NOT NULL,
	"status" "service_request_invitation_status" DEFAULT 'invited' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "quotes_idempotency_key";--> statement-breakpoint
ALTER TABLE "service_requests" ALTER COLUMN "business_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "service_requests" ALTER COLUMN "business_name_snapshot" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "request_mode" "service_request_mode" DEFAULT 'direct' NOT NULL;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "public_area_label" text;--> statement-breakpoint
ALTER TABLE "business_lead_preferences" ADD CONSTRAINT "business_lead_preferences_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_lead_preferences" ADD CONSTRAINT "business_lead_preferences_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_invitation_status_history" ADD CONSTRAINT "service_request_invitation_status_history_invitation_id_service_request_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."service_request_invitations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_invitation_status_history" ADD CONSTRAINT "service_request_invitation_status_history_changed_by_user_id_user_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_invitations" ADD CONSTRAINT "service_request_invitations_service_request_id_service_requests_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_invitations" ADD CONSTRAINT "service_request_invitations_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "business_lead_preferences_key" ON "business_lead_preferences" USING btree ("business_id","category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "service_request_invitations_key" ON "service_request_invitations" USING btree ("service_request_id","business_id");--> statement-breakpoint
CREATE INDEX "service_request_invitations_business_idx" ON "service_request_invitations" USING btree ("business_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "quotes_idempotency_key" ON "quotes" USING btree ("service_request_id","business_id","idempotency_key");--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_mode_check" CHECK ("service_requests"."request_mode" = 'open_category' OR "service_requests"."business_id" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_hired_business_check" CHECK ("service_requests"."status" NOT IN ('accepted', 'in_progress', 'completed') OR "service_requests"."business_id" IS NOT NULL);