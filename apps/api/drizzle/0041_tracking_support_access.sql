CREATE TABLE "tracking_access_grants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tracking_session_id" uuid NOT NULL,
	"granted_to_user_id" text NOT NULL,
	"case_reference" text NOT NULL,
	"justification" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tracking_access_grants" ADD CONSTRAINT "tracking_access_grants_tracking_session_id_tracking_sessions_id_fk" FOREIGN KEY ("tracking_session_id") REFERENCES "public"."tracking_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_access_grants" ADD CONSTRAINT "tracking_access_grants_granted_to_user_id_user_id_fk" FOREIGN KEY ("granted_to_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tracking_access_grants_session_idx" ON "tracking_access_grants" USING btree ("tracking_session_id");