CREATE TABLE "appointment_items" (
	"appointment_id" uuid NOT NULL,
	"item_id" uuid NOT NULL,
	"item_name_snapshot" text NOT NULL,
	"quantity" integer NOT NULL,
	"duration_minutes_snapshot" integer NOT NULL,
	"price_type_snapshot" "price_type" NOT NULL,
	"price_min_minor_snapshot" integer,
	"price_max_minor_snapshot" integer,
	"price_note_snapshot" text,
	CONSTRAINT "appointment_items_appointment_id_item_id_pk" PRIMARY KEY("appointment_id","item_id"),
	CONSTRAINT "appointment_items_quantity_check" CHECK ("appointment_items"."quantity" BETWEEN 1 AND 99),
	CONSTRAINT "appointment_items_duration_check" CHECK ("appointment_items"."duration_minutes_snapshot" >= 0)
);
--> statement-breakpoint
ALTER TABLE "appointment_items" ADD CONSTRAINT "appointment_items_appointment_id_appointments_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_items" ADD CONSTRAINT "appointment_items_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "appointment_items_item_idx" ON "appointment_items" USING btree ("item_id");--> statement-breakpoint
-- Os horários que já existem viram um carrinho de uma linha.
INSERT INTO "appointment_items" ("appointment_id", "item_id", "item_name_snapshot", "quantity", "duration_minutes_snapshot", "price_type_snapshot", "price_min_minor_snapshot", "price_max_minor_snapshot", "price_note_snapshot")
SELECT "id", "item_id", "item_name_snapshot", 1, "duration_minutes_snapshot", "price_type_snapshot", "price_min_minor_snapshot", "price_max_minor_snapshot", "price_note_snapshot" FROM "appointments";
