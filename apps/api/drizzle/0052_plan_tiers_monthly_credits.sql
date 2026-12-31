ALTER TYPE "public"."credit_source" ADD VALUE 'free_monthly';--> statement-breakpoint
ALTER TYPE "public"."credit_source" ADD VALUE 'level_monthly';--> statement-breakpoint
INSERT INTO "plans" ("code", "name", "audience") VALUES ('professional_multi', 'Profissional Plus 3', 'professional');--> statement-breakpoint
INSERT INTO "plan_features" ("plan_id", "feature_key", "enabled", "numeric_limit")
SELECT n."id", f."feature_key", f."enabled", f."numeric_limit"
FROM "plan_features" f
JOIN "plans" o ON o."id" = f."plan_id" AND o."code" = 'professional_plus'
CROSS JOIN "plans" n
WHERE n."code" = 'professional_multi';--> statement-breakpoint
INSERT INTO "plan_features" ("plan_id", "feature_key", "numeric_limit")
SELECT p."id", 'business_limit', CASE p."code" WHEN 'professional_multi' THEN 3 ELSE 1 END
FROM "plans" p WHERE p."audience" = 'professional';
