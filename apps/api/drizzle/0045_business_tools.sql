ALTER TABLE "businesses" ADD COLUMN "booking_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "catalog_visible" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "whatsapp_enabled" boolean DEFAULT true NOT NULL;