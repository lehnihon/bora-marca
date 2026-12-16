CREATE TYPE "public"."business_capability" AS ENUM('scheduled_services', 'on_demand_services', 'products');--> statement-breakpoint
CREATE TYPE "public"."category_kind" AS ENUM('business', 'service', 'product');--> statement-breakpoint
CREATE TYPE "public"."business_claim_state" AS ENUM('unclaimed', 'pending', 'claimed');--> statement-breakpoint
CREATE TYPE "public"."coordinates_source" AS ENUM('device_gps', 'manual_pin', 'geocoded_address', 'neighborhood_centroid', 'city_centroid');--> statement-breakpoint
CREATE TYPE "public"."location_visibility" AS ENUM('exact', 'neighborhood_only');--> statement-breakpoint
CREATE TYPE "public"."business_member_role" AS ENUM('owner', 'manager', 'staff');--> statement-breakpoint
CREATE TYPE "public"."business_membership_status" AS ENUM('invited', 'active', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."business_moderation_status" AS ENUM('pending', 'approved', 'rejected', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."service_area_kind" AS ENUM('radius', 'municipality');--> statement-breakpoint
CREATE TABLE "business_capabilities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"capability" "business_capability" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"name" text NOT NULL,
	"address_line1" text,
	"address_line2" text,
	"district" text,
	"city" text,
	"state_code" text,
	"postal_code" text,
	"country_code" text DEFAULT 'BR' NOT NULL,
	"latitude" numeric(8, 6),
	"longitude" numeric(9, 6),
	"location_precision" "location_precision" DEFAULT 'city' NOT NULL,
	"coordinates_source" "coordinates_source",
	"accuracy_m" integer,
	"geocoded_at" timestamp with time zone,
	"geocoding_provider" text,
	"location_visibility" "location_visibility" DEFAULT 'neighborhood_only' NOT NULL,
	"timezone" text DEFAULT 'America/Sao_Paulo' NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"pickup_enabled" boolean DEFAULT false NOT NULL,
	"delivery_enabled" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "business_locations_id_business_key" UNIQUE("id","business_id"),
	CONSTRAINT "business_locations_coordinates_check" CHECK (("business_locations"."latitude" IS NULL AND "business_locations"."longitude" IS NULL AND "business_locations"."coordinates_source" IS NULL) OR ("business_locations"."latitude" IS NOT NULL AND "business_locations"."longitude" IS NOT NULL AND "business_locations"."coordinates_source" IS NOT NULL AND "business_locations"."latitude" BETWEEN -90 AND 90 AND "business_locations"."longitude" BETWEEN -180 AND 180)),
	CONSTRAINT "business_locations_accuracy_check" CHECK ("business_locations"."accuracy_m" IS NULL OR "business_locations"."accuracy_m" >= 0)
);
--> statement-breakpoint
CREATE TABLE "business_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"role" "business_member_role" NOT NULL,
	"status" "business_membership_status" DEFAULT 'invited' NOT NULL,
	"invited_by_user_id" text,
	"joined_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_quote_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_service_areas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"location_id" uuid,
	"area_kind" "service_area_kind" NOT NULL,
	"center_latitude" numeric(8, 6),
	"center_longitude" numeric(9, 6),
	"radius_m" integer,
	"city_id" uuid,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_area_shape_check" CHECK (("business_service_areas"."area_kind" = 'radius' AND "business_service_areas"."center_latitude" IS NOT NULL AND "business_service_areas"."center_longitude" IS NOT NULL AND "business_service_areas"."radius_m" > 0 AND "business_service_areas"."city_id" IS NULL) OR ("business_service_areas"."area_kind" = 'municipality' AND "business_service_areas"."city_id" IS NOT NULL AND "business_service_areas"."center_latitude" IS NULL AND "business_service_areas"."center_longitude" IS NULL AND "business_service_areas"."radius_m" IS NULL)),
	CONSTRAINT "service_area_center_check" CHECK ("business_service_areas"."center_latitude" IS NULL OR ("business_service_areas"."center_latitude" BETWEEN -90 AND 90 AND "business_service_areas"."center_longitude" BETWEEN -180 AND 180))
);
--> statement-breakpoint
CREATE TABLE "businesses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_id" uuid NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"legal_name" text,
	"description" text,
	"phone_e164" text,
	"email" text,
	"website_url" text,
	"default_timezone" text DEFAULT 'America/Sao_Paulo' NOT NULL,
	"claim_state" "business_claim_state" DEFAULT 'unclaimed' NOT NULL,
	"moderation_status" "business_moderation_status" DEFAULT 'pending' NOT NULL,
	"public_source_opt_out_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "businesses_slug_check" CHECK ("businesses"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "businesses_name_check" CHECK (length(btrim("businesses"."name")) > 0),
	CONSTRAINT "businesses_phone_e164_check" CHECK ("businesses"."phone_e164" IS NULL OR "businesses"."phone_e164" ~ '^\+[1-9][0-9]{7,14}$')
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_id" uuid,
	"kind" "category_kind" NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_slug_check" CHECK ("categories"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
--> statement-breakpoint
ALTER TABLE "business_capabilities" ADD CONSTRAINT "business_capabilities_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_categories" ADD CONSTRAINT "business_categories_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_categories" ADD CONSTRAINT "business_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_locations" ADD CONSTRAINT "business_locations_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_members" ADD CONSTRAINT "business_members_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_members" ADD CONSTRAINT "business_members_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_members" ADD CONSTRAINT "business_members_invited_by_user_id_user_id_fk" FOREIGN KEY ("invited_by_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_quote_categories" ADD CONSTRAINT "business_quote_categories_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_quote_categories" ADD CONSTRAINT "business_quote_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_service_areas" ADD CONSTRAINT "business_service_areas_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_service_areas" ADD CONSTRAINT "business_service_areas_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_service_areas" ADD CONSTRAINT "business_service_areas_location_fk" FOREIGN KEY ("location_id","business_id") REFERENCES "public"."business_locations"("id","business_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "business_capabilities_key" ON "business_capabilities" USING btree ("business_id","capability");--> statement-breakpoint
CREATE UNIQUE INDEX "business_categories_key" ON "business_categories" USING btree ("business_id","category_id");--> statement-breakpoint
CREATE INDEX "business_categories_category_idx" ON "business_categories" USING btree ("category_id","business_id");--> statement-breakpoint
CREATE UNIQUE INDEX "business_locations_primary_key" ON "business_locations" USING btree ("business_id") WHERE "business_locations"."is_primary" AND "business_locations"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "business_locations_coordinates_idx" ON "business_locations" USING btree ("latitude","longitude");--> statement-breakpoint
CREATE UNIQUE INDEX "business_members_business_user_key" ON "business_members" USING btree ("business_id","user_id");--> statement-breakpoint
CREATE INDEX "business_members_user_idx" ON "business_members" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "business_quote_categories_key" ON "business_quote_categories" USING btree ("business_id","category_id");--> statement-breakpoint
CREATE INDEX "business_quote_categories_category_idx" ON "business_quote_categories" USING btree ("category_id","business_id");--> statement-breakpoint
CREATE INDEX "business_service_areas_business_idx" ON "business_service_areas" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "business_service_areas_city_idx" ON "business_service_areas" USING btree ("city_id","business_id");--> statement-breakpoint
CREATE INDEX "business_service_areas_center_idx" ON "business_service_areas" USING btree ("center_latitude","center_longitude");--> statement-breakpoint
CREATE UNIQUE INDEX "businesses_slug_key" ON "businesses" USING btree ("slug") WHERE "businesses"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "businesses_city_moderation_idx" ON "businesses" USING btree ("city_id","moderation_status","id");--> statement-breakpoint
CREATE UNIQUE INDEX "categories_kind_slug_key" ON "categories" USING btree ("kind","slug") WHERE "categories"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;