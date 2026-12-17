CREATE TABLE "catalog_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"service_id" uuid,
	"product_id" uuid,
	"media_id" uuid NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_media_media_key" UNIQUE("media_id"),
	CONSTRAINT "catalog_media_target_check" CHECK (("catalog_media"."service_id" IS NOT NULL) <> ("catalog_media"."product_id" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "catalog_media" ADD CONSTRAINT "catalog_media_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_media" ADD CONSTRAINT "catalog_media_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_media" ADD CONSTRAINT "catalog_media_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_media" ADD CONSTRAINT "catalog_media_media_fk" FOREIGN KEY ("media_id","business_id") REFERENCES "public"."media_assets"("id","business_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "catalog_media_service_idx" ON "catalog_media" USING btree ("service_id");--> statement-breakpoint
CREATE INDEX "catalog_media_product_idx" ON "catalog_media" USING btree ("product_id");