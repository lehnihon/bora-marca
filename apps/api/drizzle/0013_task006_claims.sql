CREATE TYPE "public"."claim_status" AS ENUM('started', 'pending_contact_verification', 'pending_manual_review', 'approved', 'rejected', 'expired', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."claim_verification_method" AS ENUM('otp', 'manual_evidence');--> statement-breakpoint
CREATE TYPE "public"."claim_verification_status" AS ENUM('pending', 'verified', 'expired', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."privacy_request_status" AS ENUM('received', 'in_review', 'awaiting_requester', 'completed', 'rejected', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."privacy_request_type" AS ENUM('access', 'export', 'correction', 'erasure', 'public_source_opt_out');--> statement-breakpoint
CREATE TYPE "public"."verification_channel" AS ENUM('whatsapp', 'sms', 'corporate_email');--> statement-breakpoint
CREATE TABLE "business_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"claimant_user_id" text NOT NULL,
	"status" "claim_status" DEFAULT 'started' NOT NULL,
	"submitted_at" timestamp with time zone,
	"decided_at" timestamp with time zone,
	"reviewer_user_id" text,
	"decision_reason" text,
	"appeal_reason" text,
	"appealed_at" timestamp with time zone,
	"appeal_decided_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "claim_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" uuid NOT NULL,
	"method" "claim_verification_method" NOT NULL,
	"channel" "verification_channel",
	"destination_masked" text,
	"destination_hash" text,
	"requester_ip_hash" text,
	"otp_hash" text,
	"status" "claim_verification_status" DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 5 NOT NULL,
	"last_attempt_at" timestamp with time zone,
	"verified_at" timestamp with time zone,
	"manual_document_number_ciphertext" text,
	"manual_document_number_hash" text,
	"manual_evidence_media_id" uuid,
	"manual_evidence_note" text,
	"reviewer_user_id" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "claim_verification_attempts_check" CHECK ("claim_verifications"."attempt_count" >= 0 AND "claim_verifications"."attempt_count" <= "claim_verifications"."max_attempts"),
	CONSTRAINT "claim_verification_shape_check" CHECK (("claim_verifications"."method" = 'otp' AND "claim_verifications"."channel" IS NOT NULL AND "claim_verifications"."destination_masked" IS NOT NULL AND "claim_verifications"."otp_hash" IS NOT NULL AND "claim_verifications"."expires_at" IS NOT NULL AND "claim_verifications"."manual_document_number_hash" IS NULL AND "claim_verifications"."manual_evidence_media_id" IS NULL) OR ("claim_verifications"."method" = 'manual_evidence' AND "claim_verifications"."channel" IS NULL AND "claim_verifications"."otp_hash" IS NULL AND "claim_verifications"."manual_document_number_ciphertext" IS NOT NULL AND "claim_verifications"."manual_document_number_hash" IS NOT NULL AND "claim_verifications"."manual_evidence_media_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "privacy_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text,
	"business_id" uuid,
	"request_type" "privacy_request_type" NOT NULL,
	"requester_contact_ciphertext" text,
	"requester_contact_hash" text,
	"requester_ip_hash" text,
	"status" "privacy_request_status" DEFAULT 'received' NOT NULL,
	"details" text NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"processed_by_user_id" text,
	"resolution_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "privacy_requests_requester_check" CHECK ("privacy_requests"."user_id" IS NOT NULL OR "privacy_requests"."requester_contact_hash" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "public_data_suppressions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_name" text NOT NULL,
	"external_record_key_hash" text NOT NULL,
	"contact_hash" text,
	"business_id" uuid,
	"reason" text NOT NULL,
	"requested_at" timestamp with time zone NOT NULL,
	"retention_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "business_claims" ADD CONSTRAINT "business_claims_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_claims" ADD CONSTRAINT "business_claims_claimant_user_id_user_id_fk" FOREIGN KEY ("claimant_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_claims" ADD CONSTRAINT "business_claims_reviewer_user_id_user_id_fk" FOREIGN KEY ("reviewer_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_verifications" ADD CONSTRAINT "claim_verifications_claim_id_business_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."business_claims"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_verifications" ADD CONSTRAINT "claim_verifications_manual_evidence_media_id_media_assets_id_fk" FOREIGN KEY ("manual_evidence_media_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_verifications" ADD CONSTRAINT "claim_verifications_reviewer_user_id_user_id_fk" FOREIGN KEY ("reviewer_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "privacy_requests" ADD CONSTRAINT "privacy_requests_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "privacy_requests" ADD CONSTRAINT "privacy_requests_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "privacy_requests" ADD CONSTRAINT "privacy_requests_processed_by_user_id_user_id_fk" FOREIGN KEY ("processed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "public_data_suppressions" ADD CONSTRAINT "public_data_suppressions_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "business_claims_active_key" ON "business_claims" USING btree ("business_id") WHERE "business_claims"."status" IN ('started', 'pending_contact_verification', 'pending_manual_review');--> statement-breakpoint
CREATE INDEX "business_claims_claimant_idx" ON "business_claims" USING btree ("claimant_user_id","created_at");--> statement-breakpoint
CREATE INDEX "business_claims_status_idx" ON "business_claims" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "claim_verifications_pending_key" ON "claim_verifications" USING btree ("claim_id") WHERE "claim_verifications"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "claim_verifications_destination_idx" ON "claim_verifications" USING btree ("destination_hash","created_at");--> statement-breakpoint
CREATE INDEX "claim_verifications_ip_idx" ON "claim_verifications" USING btree ("requester_ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "privacy_requests_status_idx" ON "privacy_requests" USING btree ("status","due_at");--> statement-breakpoint
CREATE INDEX "privacy_requests_ip_idx" ON "privacy_requests" USING btree ("requester_ip_hash","requested_at");--> statement-breakpoint
CREATE UNIQUE INDEX "public_data_suppressions_key" ON "public_data_suppressions" USING btree ("source_name","external_record_key_hash");