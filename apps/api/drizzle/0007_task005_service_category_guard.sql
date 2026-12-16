CREATE TRIGGER "services_category_kind"
  BEFORE INSERT OR UPDATE ON "services"
  FOR EACH ROW EXECUTE FUNCTION "require_category_kind"('service');
