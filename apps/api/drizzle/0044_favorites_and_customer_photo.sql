ALTER TYPE "public"."media_purpose" ADD VALUE 'customer_photo';--> statement-breakpoint
CREATE TABLE "favorites" (
	"user_id" text NOT NULL,
	"business_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favorites_user_id_business_id_pk" PRIMARY KEY("user_id","business_id")
);
--> statement-breakpoint
ALTER TABLE "media_assets" DROP CONSTRAINT "media_assets_kind_by_purpose_check";--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "photo_media_id" uuid;--> statement-breakpoint
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_photo_media_id_media_assets_id_fk" FOREIGN KEY ("photo_media_id") REFERENCES "public"."media_assets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_kind_by_purpose_check" CHECK (("media_assets"."purpose" IN ('business_logo', 'business_cover', 'business_gallery', 'service_photo', 'product_photo') AND "media_assets"."media_kind" = 'image')
        OR ("media_assets"."purpose" = 'request_attachment' AND "media_assets"."media_kind" IN ('image', 'audio'))
        OR ("media_assets"."purpose" = 'claim_evidence' AND "media_assets"."media_kind" IN ('image', 'document'))
        OR ("media_assets"."purpose"::text = 'customer_photo' AND "media_assets"."media_kind" = 'image'));