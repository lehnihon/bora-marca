ALTER TYPE "public"."notification_type" ADD VALUE 'plan_update' BEFORE 'marketing';--> statement-breakpoint
CREATE TABLE "booking_restriction_rules" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"cancellation_threshold" integer NOT NULL,
	"cancellation_window_days" integer NOT NULL,
	"no_show_threshold" integer NOT NULL,
	"no_show_window_days" integer NOT NULL,
	"pause_days" integer NOT NULL,
	"updated_by_user_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_restriction_rules_single_check" CHECK ("booking_restriction_rules"."id" = 1),
	CONSTRAINT "booking_restriction_rules_range_check" CHECK ("booking_restriction_rules"."cancellation_threshold" BETWEEN 1 AND 50 AND "booking_restriction_rules"."no_show_threshold" BETWEEN 1 AND 50 AND "booking_restriction_rules"."cancellation_window_days" BETWEEN 1 AND 365 AND "booking_restriction_rules"."no_show_window_days" BETWEEN 1 AND 365 AND "booking_restriction_rules"."pause_days" BETWEEN 1 AND 90)
);
--> statement-breakpoint
CREATE TABLE "app_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event" text NOT NULL,
	"user_id" text,
	"subject_type" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_events_event_check" CHECK ("app_events"."event" IN ('whatsapp_shortcut_opened')),
	CONSTRAINT "app_events_subject_check" CHECK ("app_events"."subject_type" IN ('appointment', 'service_request', 'order'))
);
--> statement-breakpoint
CREATE TABLE "entitlement_grants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"feature_key" text NOT NULL,
	"amount" integer NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"granted_by_user_id" text NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entitlement_grants_feature_check" CHECK ("entitlement_grants"."feature_key" = 'profile_photo_bonus'),
	CONSTRAINT "entitlement_grants_amount_check" CHECK ("entitlement_grants"."amount" BETWEEN 1 AND 2),
	CONSTRAINT "entitlement_grants_period_check" CHECK ("entitlement_grants"."ends_at" > "entitlement_grants"."starts_at" AND "entitlement_grants"."ends_at" <= "entitlement_grants"."starts_at" + interval '7 days')
);
--> statement-breakpoint
ALTER TABLE "booking_restriction_rules" ADD CONSTRAINT "booking_restriction_rules_updated_by_user_id_user_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_events" ADD CONSTRAINT "app_events_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entitlement_grants" ADD CONSTRAINT "entitlement_grants_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entitlement_grants" ADD CONSTRAINT "entitlement_grants_granted_by_user_id_user_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "app_events_once_key" ON "app_events" USING btree ("event","user_id","subject_type","subject_id");--> statement-breakpoint
CREATE INDEX "app_events_event_idx" ON "app_events" USING btree ("event","occurred_at");--> statement-breakpoint
CREATE INDEX "entitlement_grants_business_idx" ON "entitlement_grants" USING btree ("business_id","ends_at");