-- Barreira final contra reserva dupla (DATABASE_SCHEMA §4.5): intervalos [início, fim) que se sobrepõem.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_staff_overlap"
  EXCLUDE USING gist ("staff_member_id" WITH =, tstzrange("starts_at", "ends_at", '[)') WITH &&)
  WHERE ("staff_member_id" IS NOT NULL AND "status" IN ('pending_provider', 'confirmed', 'on_the_way', 'in_progress'));
--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_business_overlap"
  EXCLUDE USING gist ("business_id" WITH =, tstzrange("starts_at", "ends_at", '[)') WITH &&)
  WHERE ("staff_member_id" IS NULL AND "status" IN ('pending_provider', 'confirmed', 'on_the_way', 'in_progress'));
--> statement-breakpoint
CREATE TRIGGER "appointment_status_history_append_only"
  BEFORE UPDATE OR DELETE ON "appointment_status_history"
  FOR EACH ROW EXECUTE FUNCTION "prevent_append_only_mutation"();
