CREATE TYPE "public"."tracking_status" AS ENUM('inactive', 'active', 'arrived', 'completed', 'cancelled', 'expired');--> statement-breakpoint
CREATE TABLE "tracking_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tracking_session_id" uuid NOT NULL,
	"sequence_no" integer NOT NULL,
	"client_event_id" uuid NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	"latitude" numeric(8, 6) NOT NULL,
	"longitude" numeric(9, 6) NOT NULL,
	"accuracy_m" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tracking_points_latitude_check" CHECK ("tracking_points"."latitude" BETWEEN -90 AND 90),
	CONSTRAINT "tracking_points_longitude_check" CHECK ("tracking_points"."longitude" BETWEEN -180 AND 180),
	CONSTRAINT "tracking_points_accuracy_check" CHECK ("tracking_points"."accuracy_m" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tracking_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"appointment_id" uuid,
	"service_request_id" uuid,
	"order_id" uuid,
	"status" "tracking_status" DEFAULT 'inactive' NOT NULL,
	"created_by_user_id" text NOT NULL,
	"consent_granted_by_user_id" text,
	"consented_at" timestamp with time zone,
	"consent_version" text,
	"consent_revoked_at" timestamp with time zone,
	"revocation_reason" text,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"last_point_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	"access_expires_at" timestamp with time zone,
	"retention_until" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tracking_exactly_one_source" CHECK (num_nonnulls("tracking_sessions"."appointment_id", "tracking_sessions"."service_request_id", "tracking_sessions"."order_id") = 1),
	CONSTRAINT "tracking_active_consent" CHECK ("tracking_sessions"."status" <> 'active' OR ("tracking_sessions"."consented_at" IS NOT NULL AND "tracking_sessions"."consent_version" IS NOT NULL AND "tracking_sessions"."started_at" IS NOT NULL)),
	CONSTRAINT "tracking_terminal_ended" CHECK ("tracking_sessions"."status" IN ('inactive', 'active') OR "tracking_sessions"."ended_at" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "tracking_points" ADD CONSTRAINT "tracking_points_tracking_session_id_tracking_sessions_id_fk" FOREIGN KEY ("tracking_session_id") REFERENCES "public"."tracking_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_sessions" ADD CONSTRAINT "tracking_sessions_appointment_id_appointments_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_sessions" ADD CONSTRAINT "tracking_sessions_service_request_id_service_requests_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_sessions" ADD CONSTRAINT "tracking_sessions_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_sessions" ADD CONSTRAINT "tracking_sessions_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_sessions" ADD CONSTRAINT "tracking_sessions_consent_granted_by_user_id_user_id_fk" FOREIGN KEY ("consent_granted_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tracking_points_sequence_uq" ON "tracking_points" USING btree ("tracking_session_id","sequence_no");--> statement-breakpoint
CREATE UNIQUE INDEX "tracking_points_event_uq" ON "tracking_points" USING btree ("tracking_session_id","client_event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tracking_appointment_uq" ON "tracking_sessions" USING btree ("appointment_id") WHERE "tracking_sessions"."appointment_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "tracking_request_uq" ON "tracking_sessions" USING btree ("service_request_id") WHERE "tracking_sessions"."service_request_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "tracking_order_uq" ON "tracking_sessions" USING btree ("order_id") WHERE "tracking_sessions"."order_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "tracking_status_expires_idx" ON "tracking_sessions" USING btree ("status","expires_at");