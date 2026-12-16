-- Serviço e profissional precisam ser do mesmo negócio (DATABASE_SCHEMA §4.4).
CREATE FUNCTION "require_same_business_staff"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "services" s JOIN "staff_members" m ON m.business_id = s.business_id
    WHERE s.id = NEW.service_id AND m.id = NEW.staff_member_id
  ) THEN
    RAISE EXCEPTION 'service and staff member must belong to the same business'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "service_staff_same_business"
  BEFORE INSERT OR UPDATE ON "service_staff"
  FOR EACH ROW EXECUTE FUNCTION "require_same_business_staff"();
