CREATE TYPE "public"."city_status" AS ENUM('inactive', 'active', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."location_precision" AS ENUM('exact', 'street', 'neighborhood', 'city');--> statement-breakpoint
CREATE TABLE "cities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"state_code" text DEFAULT 'SP' NOT NULL,
	"country_code" text DEFAULT 'BR' NOT NULL,
	"timezone" text DEFAULT 'America/Sao_Paulo' NOT NULL,
	"status" "city_status" DEFAULT 'inactive' NOT NULL,
	"activated_at" timestamp with time zone,
	"deactivated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cities_name_unique" UNIQUE("name"),
	CONSTRAINT "cities_slug_unique" UNIQUE("slug"),
	CONSTRAINT "cities_slug_check" CHECK ("cities"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "cities_state_code_check" CHECK ("cities"."state_code" ~ '^[A-Z]{2}$'),
	CONSTRAINT "cities_country_code_check" CHECK ("cities"."country_code" ~ '^[A-Z]{2}$')
);
--> statement-breakpoint
CREATE TABLE "neighborhoods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_id" uuid NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"centroid_latitude" numeric(8, 6) NOT NULL,
	"centroid_longitude" numeric(9, 6) NOT NULL,
	"precision" "location_precision" DEFAULT 'neighborhood' NOT NULL,
	"source" text NOT NULL,
	"source_reference" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "neighborhoods_slug_check" CHECK ("neighborhoods"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "neighborhoods_latitude_check" CHECK ("neighborhoods"."centroid_latitude" BETWEEN -90 AND 90),
	CONSTRAINT "neighborhoods_longitude_check" CHECK ("neighborhoods"."centroid_longitude" BETWEEN -180 AND 180),
	CONSTRAINT "neighborhoods_precision_check" CHECK ("neighborhoods"."precision" IN ('neighborhood', 'city')),
	CONSTRAINT "neighborhoods_source_check" CHECK (length(btrim("neighborhoods"."source")) > 0)
);
--> statement-breakpoint
ALTER TABLE "neighborhoods" ADD CONSTRAINT "neighborhoods_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "neighborhoods_city_slug_key" ON "neighborhoods" USING btree ("city_id","slug");--> statement-breakpoint
CREATE INDEX "neighborhoods_city_active_idx" ON "neighborhoods" USING btree ("city_id","is_active");--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;