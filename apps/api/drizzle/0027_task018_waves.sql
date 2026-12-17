CREATE TYPE "public"."service_request_invitation_wave" AS ENUM('priority', 'standard');--> statement-breakpoint
ALTER TYPE "public"."service_request_invitation_status" ADD VALUE 'scheduled';--> statement-breakpoint
ALTER TABLE "service_request_invitations" ADD COLUMN "wave" "service_request_invitation_wave" DEFAULT 'standard' NOT NULL;--> statement-breakpoint
ALTER TABLE "service_request_invitations" ADD COLUMN "available_at" timestamp with time zone DEFAULT now() NOT NULL;