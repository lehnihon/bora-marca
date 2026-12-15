-- user_consents e audit_logs são append-only (DATABASE_SCHEMA §2.2): correção é feita por novo evento, nunca por
-- UPDATE/DELETE. O trigger vale para qualquer cliente SQL, não só para a aplicação. TRUNCATE também é bloqueado.
CREATE FUNCTION "prevent_append_only_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'table % is append-only: % is not allowed', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "user_consents_append_only"
  BEFORE UPDATE OR DELETE ON "user_consents"
  FOR EACH ROW EXECUTE FUNCTION "prevent_append_only_mutation"();
--> statement-breakpoint
CREATE TRIGGER "user_consents_no_truncate"
  BEFORE TRUNCATE ON "user_consents"
  FOR EACH STATEMENT EXECUTE FUNCTION "prevent_append_only_mutation"();
--> statement-breakpoint
CREATE TRIGGER "audit_logs_append_only"
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION "prevent_append_only_mutation"();
--> statement-breakpoint
CREATE TRIGGER "audit_logs_no_truncate"
  BEFORE TRUNCATE ON "audit_logs"
  FOR EACH STATEMENT EXECUTE FUNCTION "prevent_append_only_mutation"();
