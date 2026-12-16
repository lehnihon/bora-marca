CREATE TYPE "public"."appointment_booking_mode" AS ENUM('instant', 'manual_optional');--> statement-breakpoint
CREATE TYPE "public"."appointment_status" AS ENUM('pending_provider', 'confirmed', 'on_the_way', 'in_progress', 'completed', 'rejected', 'cancelled', 'expired', 'no_show');--> statement-breakpoint
CREATE TYPE "public"."direct_payment_method" AS ENUM('pix', 'cash', 'provider_card_machine', 'other_direct');--> statement-breakpoint
CREATE TYPE "public"."direct_payment_status" AS ENUM('pending', 'reported_paid', 'reported_refunded');--> statement-breakpoint
CREATE TYPE "public"."reschedule_proposal_status" AS ENUM('pending', 'accepted', 'rejected', 'cancelled', 'expired');--> statement-breakpoint
CREATE TABLE "appointment_reschedule_proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"appointment_id" uuid NOT NULL,
	"proposed_by_user_id" text NOT NULL,
	"proposed_by_role" text NOT NULL,
	"proposed_starts_at" timestamp with time zone NOT NULL,
	"proposed_ends_at" timestamp with time zone NOT NULL,
	"proposed_staff_member_id" uuid,
	"status" "reschedule_proposal_status" DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"decided_by_user_id" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "appointment_reschedule_range_check" CHECK ("appointment_reschedule_proposals"."proposed_ends_at" > "appointment_reschedule_proposals"."proposed_starts_at")
);
--> statement-breakpoint
CREATE TABLE "appointment_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"appointment_id" uuid NOT NULL,
	"from_status" "appointment_status",
	"to_status" "appointment_status" NOT NULL,
	"changed_by_user_id" text,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "appointments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_id" uuid NOT NULL,
	"business_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"customer_user_id" text NOT NULL,
	"staff_member_id" uuid,
	"status" "appointment_status" NOT NULL,
	"booking_mode" "appointment_booking_mode" NOT NULL,
	"confirmed_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"business_timezone" text NOT NULL,
	"service_name_snapshot" text NOT NULL,
	"duration_minutes_snapshot" integer NOT NULL,
	"buffer_minutes_snapshot" integer NOT NULL,
	"price_type_snapshot" "price_type" NOT NULL,
	"price_min_minor_snapshot" integer,
	"price_max_minor_snapshot" integer,
	"price_note_snapshot" text,
	"currency" text NOT NULL,
	"business_name_snapshot" text NOT NULL,
	"customer_name_snapshot" text NOT NULL,
	"customer_phone_e164_snapshot" text,
	"staff_name_snapshot" text,
	"cancellation_policy_snapshot" text,
	"location_id" uuid,
	"location_address_snapshot" text,
	"customer_notes" text,
	"cancellation_reason" text,
	"cancelled_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"no_show_party" text,
	"dispute_reason" text,
	"dispute_opened_by_user_id" text,
	"dispute_opened_at" timestamp with time zone,
	"payment_method" "direct_payment_method" NOT NULL,
	"payment_status" "direct_payment_status" DEFAULT 'pending' NOT NULL,
	"payment_reported_by_user_id" text,
	"payment_reported_at" timestamp with time zone,
	"idempotency_key" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "appointments_range_check" CHECK ("appointments"."ends_at" > "appointments"."starts_at"),
	CONSTRAINT "appointments_no_show_check" CHECK ("appointments"."no_show_party" IS NULL OR "appointments"."no_show_party" IN ('customer', 'provider')),
	CONSTRAINT "appointments_payment_report_check" CHECK ("appointments"."payment_status" = 'pending' OR ("appointments"."payment_reported_by_user_id" IS NOT NULL AND "appointments"."payment_reported_at" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "appointment_reschedule_proposals" ADD CONSTRAINT "appointment_reschedule_proposals_appointment_id_appointments_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_reschedule_proposals" ADD CONSTRAINT "appointment_reschedule_proposals_proposed_by_user_id_user_id_fk" FOREIGN KEY ("proposed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_reschedule_proposals" ADD CONSTRAINT "appointment_reschedule_proposals_proposed_staff_member_id_staff_members_id_fk" FOREIGN KEY ("proposed_staff_member_id") REFERENCES "public"."staff_members"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_reschedule_proposals" ADD CONSTRAINT "appointment_reschedule_proposals_decided_by_user_id_user_id_fk" FOREIGN KEY ("decided_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_status_history" ADD CONSTRAINT "appointment_status_history_appointment_id_appointments_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_status_history" ADD CONSTRAINT "appointment_status_history_changed_by_user_id_user_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_customer_user_id_user_id_fk" FOREIGN KEY ("customer_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_staff_member_id_staff_members_id_fk" FOREIGN KEY ("staff_member_id") REFERENCES "public"."staff_members"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_location_id_business_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."business_locations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_dispute_opened_by_user_id_user_id_fk" FOREIGN KEY ("dispute_opened_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_payment_reported_by_user_id_user_id_fk" FOREIGN KEY ("payment_reported_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "appointment_reschedule_pending_key" ON "appointment_reschedule_proposals" USING btree ("appointment_id") WHERE "appointment_reschedule_proposals"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "appointment_status_history_idx" ON "appointment_status_history" USING btree ("appointment_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "appointments_idempotency_key" ON "appointments" USING btree ("customer_user_id","idempotency_key") WHERE "appointments"."idempotency_key" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "appointments_business_idx" ON "appointments" USING btree ("business_id","starts_at");--> statement-breakpoint
CREATE INDEX "appointments_customer_idx" ON "appointments" USING btree ("customer_user_id","starts_at");--> statement-breakpoint
CREATE INDEX "appointments_expiry_idx" ON "appointments" USING btree ("status","expires_at");