-- TASK-050: nomes de medalha e o 5º nível (Diamante), com o mesmo +1 crédito permanente.
UPDATE "levels" SET "name" = 'Bronze' WHERE "code" = 'level_1';--> statement-breakpoint
UPDATE "levels" SET "name" = 'Prata' WHERE "code" = 'level_2';--> statement-breakpoint
UPDATE "levels" SET "name" = 'Ouro' WHERE "code" = 'level_3';--> statement-breakpoint
UPDATE "levels" SET "name" = 'Platina' WHERE "code" = 'level_4';--> statement-breakpoint
INSERT INTO "levels" ("code", "name", "minimum_lifetime_points", "credit_bonus", "sort_order") VALUES
  ('level_5', 'Diamante', 1500, 1, 5);
