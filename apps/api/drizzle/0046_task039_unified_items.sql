-- TASK-039 / ADR 0024: serviços e produtos viram `items`. Os UUIDs são preservados.
ALTER TABLE "services" RENAME TO "items";--> statement-breakpoint
ALTER TABLE "service_staff" RENAME TO "item_staff";--> statement-breakpoint
ALTER TABLE "item_staff" RENAME COLUMN "service_id" TO "item_id";--> statement-breakpoint
ALTER TABLE "items" RENAME CONSTRAINT "services_pkey" TO "items_pkey";--> statement-breakpoint
ALTER TABLE "items" RENAME CONSTRAINT "services_business_id_businesses_id_fk" TO "items_business_id_businesses_id_fk";--> statement-breakpoint
ALTER TABLE "items" RENAME CONSTRAINT "services_category_id_categories_id_fk" TO "items_category_id_categories_id_fk";--> statement-breakpoint
ALTER TABLE "items" RENAME CONSTRAINT "services_name_check" TO "items_name_check";--> statement-breakpoint
ALTER TABLE "items" RENAME CONSTRAINT "services_currency_check" TO "items_currency_check";--> statement-breakpoint
ALTER TABLE "items" RENAME CONSTRAINT "services_price_shape_check" TO "items_price_shape_check";--> statement-breakpoint
ALTER TABLE "items" RENAME CONSTRAINT "services_buffer_check" TO "items_buffer_check";--> statement-breakpoint
ALTER TABLE "items" DROP CONSTRAINT "services_duration_check";--> statement-breakpoint
ALTER INDEX "services_business_slug_key" RENAME TO "items_business_slug_key";--> statement-breakpoint
ALTER INDEX "services_category_idx" RENAME TO "items_category_idx";--> statement-breakpoint
ALTER TABLE "item_staff" RENAME CONSTRAINT "service_staff_pkey" TO "item_staff_pkey";--> statement-breakpoint
ALTER TABLE "item_staff" RENAME CONSTRAINT "service_staff_service_id_services_id_fk" TO "item_staff_item_id_items_id_fk";--> statement-breakpoint
ALTER TABLE "item_staff" RENAME CONSTRAINT "service_staff_staff_member_id_staff_members_id_fk" TO "item_staff_staff_member_id_staff_members_id_fk";--> statement-breakpoint
ALTER INDEX "service_staff_key" RENAME TO "item_staff_key";--> statement-breakpoint
ALTER INDEX "service_staff_member_idx" RENAME TO "item_staff_member_idx";--> statement-breakpoint

-- Guards antigos saem antes de mexer nas categorias; voltam no fim.
DROP TRIGGER "services_category_kind" ON "items";--> statement-breakpoint
DROP TRIGGER "service_staff_same_business" ON "item_staff";--> statement-breakpoint
DROP FUNCTION "require_same_business_staff"();--> statement-breakpoint
DROP TRIGGER "business_quote_categories_kind" ON "business_quote_categories";--> statement-breakpoint

-- Categorias `service` e `product` viram `item`; slug repetido ganha sufixo.
UPDATE "categories" p SET "slug" = p."slug" || '-' || left(p."id"::text, 8)
  WHERE p."kind" = 'product' AND p."deleted_at" IS NULL AND EXISTS (
    SELECT 1 FROM "categories" s WHERE s."kind" = 'service' AND s."slug" = p."slug" AND s."deleted_at" IS NULL);--> statement-breakpoint
ALTER TABLE "categories" ALTER COLUMN "kind" TYPE text;--> statement-breakpoint
DROP TYPE "public"."category_kind";--> statement-breakpoint
CREATE TYPE "public"."category_kind" AS ENUM('business', 'item');--> statement-breakpoint
ALTER TABLE "categories" ALTER COLUMN "kind" TYPE "public"."category_kind"
  USING (CASE WHEN "kind" = 'business' THEN 'business' ELSE 'item' END)::"public"."category_kind";--> statement-breakpoint

CREATE TYPE "public"."item_action" AS ENUM('book', 'quote', 'order');--> statement-breakpoint
ALTER TYPE "public"."service_fulfillment_mode" RENAME TO "item_fulfillment_mode";--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "action" "item_action";--> statement-breakpoint
UPDATE "items" SET "action" = (CASE WHEN "booking_mode" = 'scheduled' THEN 'book' ELSE 'quote' END)::"item_action";--> statement-breakpoint
ALTER TABLE "items" ALTER COLUMN "action" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "items" DROP COLUMN "booking_mode";--> statement-breakpoint
DROP TYPE "public"."service_booking_mode";--> statement-breakpoint
ALTER TABLE "items" ALTER COLUMN "fulfillment_mode" DROP NOT NULL;--> statement-breakpoint

-- Produto indisponível vira rascunho, para continuar fora da busca.
INSERT INTO "items" ("id", "business_id", "category_id", "name", "slug", "description", "action",
  "price_type", "price_min_minor", "price_max_minor", "currency", "price_note", "status", "deleted_at",
  "created_at", "updated_at")
SELECT p."id", p."business_id", p."category_id", p."name",
  CASE WHEN p."deleted_at" IS NULL AND EXISTS (
    SELECT 1 FROM "items" i WHERE i."business_id" = p."business_id" AND i."slug" = p."slug" AND i."deleted_at" IS NULL)
  THEN p."slug" || '-' || left(p."id"::text, 8) ELSE p."slug" END,
  p."description", 'order', p."price_type", p."price_min_minor", p."price_max_minor", p."currency",
  p."price_note",
  CASE WHEN p."status" = 'published' AND NOT p."is_available" THEN 'draft'::"catalog_status" ELSE p."status" END,
  p."deleted_at", p."created_at", p."updated_at"
FROM "products" p;--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_duration_check" CHECK (("items"."duration_minutes" IS NULL OR "items"."duration_minutes" > 0) AND ("items"."action" <> 'book' OR "items"."duration_minutes" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "items" ADD CONSTRAINT "items_fulfillment_check" CHECK ("items"."action" = 'order' OR "items"."fulfillment_mode" IS NOT NULL);--> statement-breakpoint

ALTER TABLE "appointments" RENAME COLUMN "service_id" TO "item_id";--> statement-breakpoint
ALTER TABLE "appointments" RENAME COLUMN "service_name_snapshot" TO "item_name_snapshot";--> statement-breakpoint
ALTER TABLE "appointments" RENAME CONSTRAINT "appointments_service_id_services_id_fk" TO "appointments_item_id_items_id_fk";--> statement-breakpoint
ALTER TABLE "service_requests" RENAME COLUMN "service_id" TO "item_id";--> statement-breakpoint
ALTER TABLE "service_requests" RENAME COLUMN "service_name_snapshot" TO "item_name_snapshot";--> statement-breakpoint
ALTER TABLE "service_requests" RENAME CONSTRAINT "service_requests_service_id_services_id_fk" TO "service_requests_item_id_items_id_fk";--> statement-breakpoint

-- Pedidos antigos guardam as opções no nome, para o total continuar explicado.
UPDATE "order_items" oi SET "product_name_snapshot" = oi."product_name_snapshot" || ' (' || o."names" || ')'
  FROM (SELECT "order_item_id", string_agg("option_name_snapshot", ', ' ORDER BY "created_at", "id") AS "names"
        FROM "order_item_options" GROUP BY "order_item_id") o
  WHERE o."order_item_id" = oi."id";--> statement-breakpoint
DROP TABLE "order_item_options";--> statement-breakpoint
ALTER TABLE "order_items" DROP CONSTRAINT "order_items_product_id_products_id_fk";--> statement-breakpoint
ALTER TABLE "order_items" RENAME COLUMN "product_id" TO "item_id";--> statement-breakpoint
ALTER TABLE "order_items" RENAME COLUMN "product_name_snapshot" TO "item_name_snapshot";--> statement-breakpoint
ALTER TABLE "order_items" DROP COLUMN "preparation_minutes_snapshot";--> statement-breakpoint
ALTER INDEX "order_items_product_idx" RENAME TO "order_items_item_idx";--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint

ALTER TABLE "catalog_media" DROP CONSTRAINT "catalog_media_target_check";--> statement-breakpoint
ALTER TABLE "catalog_media" DROP CONSTRAINT "catalog_media_service_id_services_id_fk";--> statement-breakpoint
ALTER TABLE "catalog_media" RENAME COLUMN "service_id" TO "item_id";--> statement-breakpoint
UPDATE "catalog_media" SET "item_id" = "product_id" WHERE "product_id" IS NOT NULL;--> statement-breakpoint
DROP INDEX "catalog_media_product_idx";--> statement-breakpoint
ALTER TABLE "catalog_media" DROP COLUMN "product_id";--> statement-breakpoint
ALTER INDEX "catalog_media_service_idx" RENAME TO "catalog_media_item_idx";--> statement-breakpoint
ALTER TABLE "catalog_media" ALTER COLUMN "item_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "catalog_media" ADD CONSTRAINT "catalog_media_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint

ALTER TABLE "promotion_posts" DROP CONSTRAINT "promotion_posts_link_check";--> statement-breakpoint
ALTER TABLE "promotion_posts" DROP CONSTRAINT "promotion_posts_service_id_services_id_fk";--> statement-breakpoint
ALTER TABLE "promotion_posts" DROP CONSTRAINT "promotion_posts_product_id_products_id_fk";--> statement-breakpoint
ALTER TABLE "promotion_posts" RENAME COLUMN "service_id" TO "item_id";--> statement-breakpoint
UPDATE "promotion_posts" SET "item_id" = "product_id" WHERE "product_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "promotion_posts" DROP COLUMN "product_id";--> statement-breakpoint
ALTER TABLE "promotion_posts" ALTER COLUMN "promotion_kind" TYPE text;--> statement-breakpoint
DROP TYPE "public"."promotion_kind";--> statement-breakpoint
CREATE TYPE "public"."promotion_kind" AS ENUM('item', 'custom');--> statement-breakpoint
ALTER TABLE "promotion_posts" ALTER COLUMN "promotion_kind" TYPE "public"."promotion_kind"
  USING (CASE WHEN "promotion_kind" = 'custom' THEN 'custom' ELSE 'item' END)::"public"."promotion_kind";--> statement-breakpoint
ALTER TABLE "promotion_posts" ADD CONSTRAINT "promotion_posts_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_posts" ADD CONSTRAINT "promotion_posts_link_check" CHECK (("promotion_posts"."promotion_kind" = 'item' AND "promotion_posts"."item_id" IS NOT NULL)
        OR ("promotion_posts"."promotion_kind" = 'custom' AND "promotion_posts"."item_id" IS NULL));--> statement-breakpoint

DROP TABLE "product_options";--> statement-breakpoint
DROP TABLE "product_option_groups";--> statement-breakpoint
DROP TABLE "products";--> statement-breakpoint
DROP TYPE "public"."product_kind";--> statement-breakpoint
DROP TYPE "public"."product_fulfillment_mode";--> statement-breakpoint

-- Finalidade de foto de serviço e de produto vira `item_photo`.
ALTER TABLE "media_assets" DROP CONSTRAINT "media_assets_kind_by_purpose_check";--> statement-breakpoint
ALTER TABLE "media_assets" DROP CONSTRAINT "media_assets_business_required_check";--> statement-breakpoint
ALTER TABLE "media_assets" DROP CONSTRAINT "media_assets_public_profile_check";--> statement-breakpoint
ALTER TABLE "media_assets" ALTER COLUMN "purpose" TYPE text;--> statement-breakpoint
DROP TYPE "public"."media_purpose";--> statement-breakpoint
CREATE TYPE "public"."media_purpose" AS ENUM('business_logo', 'business_cover', 'business_gallery', 'item_photo', 'request_attachment', 'claim_evidence', 'customer_photo');--> statement-breakpoint
ALTER TABLE "media_assets" ALTER COLUMN "purpose" TYPE "public"."media_purpose"
  USING (CASE WHEN "purpose" IN ('service_photo', 'product_photo') THEN 'item_photo' ELSE "purpose" END)::"public"."media_purpose";--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_kind_by_purpose_check" CHECK (("media_assets"."purpose" IN ('business_logo', 'business_cover', 'business_gallery', 'item_photo') AND "media_assets"."media_kind" = 'image')
        OR ("media_assets"."purpose" = 'request_attachment' AND "media_assets"."media_kind" IN ('image', 'audio'))
        OR ("media_assets"."purpose" = 'claim_evidence' AND "media_assets"."media_kind" IN ('image', 'document'))
        OR ("media_assets"."purpose"::text = 'customer_photo' AND "media_assets"."media_kind" = 'image'));--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_business_required_check" CHECK ("media_assets"."purpose" NOT IN ('business_logo', 'business_cover', 'business_gallery', 'item_photo') OR "media_assets"."business_id" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_public_profile_check" CHECK ("media_assets"."visibility" = 'private' OR "media_assets"."purpose" IN ('business_logo', 'business_cover', 'business_gallery', 'item_photo'));--> statement-breakpoint

CREATE TRIGGER "items_category_kind"
  BEFORE INSERT OR UPDATE ON "items"
  FOR EACH ROW EXECUTE FUNCTION "require_category_kind"('item');--> statement-breakpoint
CREATE TRIGGER "business_quote_categories_kind"
  BEFORE INSERT OR UPDATE ON "business_quote_categories"
  FOR EACH ROW EXECUTE FUNCTION "require_category_kind"('item');--> statement-breakpoint
-- Item e profissional precisam ser do mesmo negócio (DATABASE_SCHEMA §4.4).
CREATE FUNCTION "require_same_business_staff"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "items" i JOIN "staff_members" m ON m.business_id = i.business_id
    WHERE i.id = NEW.item_id AND m.id = NEW.staff_member_id
  ) THEN
    RAISE EXCEPTION 'item and staff member must belong to the same business'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "item_staff_same_business"
  BEFORE INSERT OR UPDATE ON "item_staff"
  FOR EACH ROW EXECUTE FUNCTION "require_same_business_staff"();
