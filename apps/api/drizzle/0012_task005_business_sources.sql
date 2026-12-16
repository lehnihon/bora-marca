CREATE TYPE "public"."business_source_kind" AS ENUM('manual', 'owner_submission', 'public_source');--> statement-breakpoint
CREATE TABLE "business_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"source_kind" "business_source_kind" NOT NULL,
	"source_name" text,
	"source_url" text,
	"external_record_key" text,
	"collected_at" timestamp with time zone NOT NULL,
	"last_verified_at" timestamp with time zone,
	"purpose" text NOT NULL,
	"lawful_basis" text NOT NULL,
	"attribution_text" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "business_sources_public_name_check" CHECK ("business_sources"."source_kind" <> 'public_source' OR "business_sources"."source_name" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "business_sources" ADD CONSTRAINT "business_sources_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_sources_business_idx" ON "business_sources" USING btree ("business_id");--> statement-breakpoint
CREATE UNIQUE INDEX "business_sources_external_key" ON "business_sources" USING btree ("source_name","external_record_key") WHERE "business_sources"."external_record_key" IS NOT NULL;