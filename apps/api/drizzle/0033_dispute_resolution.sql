ALTER TABLE "appointments" ADD COLUMN "dispute_resolution" text;--> statement-breakpoint
ALTER TABLE "appointments" ADD COLUMN "dispute_resolution_notes" text;--> statement-breakpoint
ALTER TABLE "appointments" ADD COLUMN "dispute_resolved_by_user_id" text;--> statement-breakpoint
ALTER TABLE "appointments" ADD COLUMN "dispute_resolved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "appointments" ADD COLUMN "completion_reversed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "dispute_resolution" text;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "dispute_resolution_notes" text;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "dispute_resolved_by_user_id" text;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "dispute_resolved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "completion_reversed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "dispute_resolution" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "dispute_resolution_notes" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "dispute_resolved_by_user_id" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "dispute_resolved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "completion_reversed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_dispute_resolved_by_user_id_user_id_fk" FOREIGN KEY ("dispute_resolved_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_dispute_resolved_by_user_id_user_id_fk" FOREIGN KEY ("dispute_resolved_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_dispute_resolved_by_user_id_user_id_fk" FOREIGN KEY ("dispute_resolved_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;