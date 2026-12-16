ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_id_business_key" UNIQUE("id","business_id");
--> statement-breakpoint
CREATE TYPE "public"."business_media_role" AS ENUM('logo', 'cover', 'gallery');
--> statement-breakpoint
CREATE TABLE "business_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"media_id" uuid NOT NULL,
	"role" "business_media_role" NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "business_media_business_media_key" UNIQUE("business_id","media_id")
);
--> statement-breakpoint
ALTER TABLE "business_media" ADD CONSTRAINT "business_media_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "business_media" ADD CONSTRAINT "business_media_media_fk" FOREIGN KEY ("media_id","business_id") REFERENCES "public"."media_assets"("id","business_id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "business_media_logo_key" ON "business_media" USING btree ("business_id") WHERE "business_media"."role" = 'logo';
