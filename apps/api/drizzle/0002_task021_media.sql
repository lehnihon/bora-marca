CREATE TYPE "public"."media_kind" AS ENUM('image', 'audio', 'document');--> statement-breakpoint
CREATE TYPE "public"."media_purpose" AS ENUM('business_logo', 'business_cover', 'business_gallery', 'service_photo', 'product_photo', 'request_attachment', 'claim_evidence');--> statement-breakpoint
CREATE TYPE "public"."media_status" AS ENUM('pending_upload', 'processing', 'ready', 'rejected', 'failed', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."media_storage_scope" AS ENUM('private', 'public');--> statement-breakpoint
CREATE TYPE "public"."media_visibility" AS ENUM('private', 'public_profile');--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_user_id" text NOT NULL,
	"business_id" uuid,
	"purpose" "media_purpose" NOT NULL,
	"media_kind" "media_kind" NOT NULL,
	"storage_provider" text NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" text,
	"byte_size" bigint,
	"width" integer,
	"height" integer,
	"duration_ms" integer,
	"checksum_sha256" text,
	"visibility" "media_visibility" DEFAULT 'private' NOT NULL,
	"status" "media_status" DEFAULT 'pending_upload' NOT NULL,
	"failure_reason" text,
	"scan_status" text,
	"scan_reason" text,
	"alt_text" text,
	"placeholder_hash" text,
	"moderation_reason" text,
	"reviewed_by_user_id" text,
	"reviewed_at" timestamp with time zone,
	"upload_expires_at" timestamp with time zone NOT NULL,
	"uploaded_at" timestamp with time zone,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"retention_until" timestamp with time zone,
	CONSTRAINT "media_assets_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "media_assets_storage_key_check" CHECK ("media_assets"."storage_key" ~ '^private/[a-z0-9/._-]+$'),
	CONSTRAINT "media_assets_storage_provider_check" CHECK ("media_assets"."storage_provider" IN ('local', 'spaces')),
	CONSTRAINT "media_assets_kind_by_purpose_check" CHECK (("media_assets"."purpose" IN ('business_logo', 'business_cover', 'business_gallery', 'service_photo', 'product_photo') AND "media_assets"."media_kind" = 'image')
        OR ("media_assets"."purpose" = 'request_attachment' AND "media_assets"."media_kind" IN ('image', 'audio'))
        OR ("media_assets"."purpose" = 'claim_evidence' AND "media_assets"."media_kind" IN ('image', 'document'))),
	CONSTRAINT "media_assets_business_required_check" CHECK ("media_assets"."purpose" NOT IN ('business_logo', 'business_cover', 'business_gallery', 'service_photo', 'product_photo') OR "media_assets"."business_id" IS NOT NULL),
	CONSTRAINT "media_assets_public_profile_check" CHECK ("media_assets"."visibility" = 'private' OR "media_assets"."purpose" IN ('business_logo', 'business_cover', 'business_gallery')),
	CONSTRAINT "media_assets_ready_metadata_check" CHECK ("media_assets"."status" <> 'ready' OR ("media_assets"."mime_type" IS NOT NULL AND "media_assets"."byte_size" IS NOT NULL AND "media_assets"."checksum_sha256" IS NOT NULL AND "media_assets"."processed_at" IS NOT NULL)),
	CONSTRAINT "media_assets_byte_size_check" CHECK ("media_assets"."byte_size" IS NULL OR "media_assets"."byte_size" > 0),
	CONSTRAINT "media_assets_dimensions_check" CHECK (("media_assets"."width" IS NULL OR "media_assets"."width" > 0) AND ("media_assets"."height" IS NULL OR "media_assets"."height" > 0) AND ("media_assets"."duration_ms" IS NULL OR "media_assets"."duration_ms" > 0)),
	CONSTRAINT "media_assets_checksum_check" CHECK ("media_assets"."checksum_sha256" IS NULL OR "media_assets"."checksum_sha256" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "media_assets_deleted_check" CHECK (("media_assets"."status" = 'deleted') = ("media_assets"."deleted_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "media_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"media_id" uuid NOT NULL,
	"variant_key" text NOT NULL,
	"format" text NOT NULL,
	"storage_scope" "media_storage_scope" DEFAULT 'private' NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"width" integer,
	"height" integer,
	"byte_size" bigint NOT NULL,
	"checksum_sha256" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_variants_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "media_variants_variant_key_check" CHECK ("media_variants"."variant_key" ~ '^[a-z]+_[0-9]+$'),
	CONSTRAINT "media_variants_storage_key_check" CHECK (("media_variants"."storage_scope" = 'private' AND "media_variants"."storage_key" ~ '^private/media/[a-z0-9/._-]+$')
        OR ("media_variants"."storage_scope" = 'public' AND "media_variants"."storage_key" ~ '^public/profiles/[a-z0-9/._-]+$')),
	CONSTRAINT "media_variants_byte_size_check" CHECK ("media_variants"."byte_size" > 0),
	CONSTRAINT "media_variants_dimensions_check" CHECK (("media_variants"."width" IS NULL OR "media_variants"."width" > 0) AND ("media_variants"."height" IS NULL OR "media_variants"."height" > 0)),
	CONSTRAINT "media_variants_checksum_check" CHECK ("media_variants"."checksum_sha256" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_variants" ADD CONSTRAINT "media_variants_media_id_media_assets_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media_assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "media_assets_owner_idx" ON "media_assets" USING btree ("owner_user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "media_assets_business_idx" ON "media_assets" USING btree ("business_id","purpose") WHERE "media_assets"."business_id" IS NOT NULL AND "media_assets"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "media_assets_pending_expiry_idx" ON "media_assets" USING btree ("upload_expires_at") WHERE "media_assets"."status" = 'pending_upload';--> statement-breakpoint
CREATE INDEX "media_assets_retention_idx" ON "media_assets" USING btree ("retention_until") WHERE "media_assets"."retention_until" IS NOT NULL AND "media_assets"."status" <> 'deleted';--> statement-breakpoint
CREATE UNIQUE INDEX "media_variants_media_key_scope_key" ON "media_variants" USING btree ("media_id","variant_key","storage_scope");