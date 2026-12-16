-- O `kind` da categoria é invariante entre tabelas (DATABASE_SCHEMA §4.2) e não cabe em CHECK.
CREATE FUNCTION "require_category_kind"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "categories" WHERE id = NEW.category_id AND kind::text = TG_ARGV[0]) THEN
    RAISE EXCEPTION '% requires a % category', TG_TABLE_NAME, TG_ARGV[0]
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "business_categories_kind"
  BEFORE INSERT OR UPDATE ON "business_categories"
  FOR EACH ROW EXECUTE FUNCTION "require_category_kind"('business');
--> statement-breakpoint
CREATE TRIGGER "business_quote_categories_kind"
  BEFORE INSERT OR UPDATE ON "business_quote_categories"
  FOR EACH ROW EXECUTE FUNCTION "require_category_kind"('service');
--> statement-breakpoint
CREATE FUNCTION "check_category_parent_kind"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM "categories" WHERE id = NEW.parent_id AND id <> NEW.id AND kind = NEW.kind
  ) THEN
    RAISE EXCEPTION 'category parent must be another category of the same kind'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "categories_parent_kind"
  BEFORE INSERT OR UPDATE ON "categories"
  FOR EACH ROW EXECUTE FUNCTION "check_category_parent_kind"();
