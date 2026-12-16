CREATE TRIGGER "products_category_kind"
  BEFORE INSERT OR UPDATE ON "products"
  FOR EACH ROW EXECUTE FUNCTION "require_category_kind"('product');
