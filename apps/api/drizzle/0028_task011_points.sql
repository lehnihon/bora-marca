CREATE TYPE "public"."point_transaction_type" AS ENUM('earn', 'expire', 'adjustment', 'reversal');--> statement-breakpoint
CREATE TABLE "level_achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"level_id" uuid NOT NULL,
	"achieved_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "levels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"minimum_lifetime_points" integer NOT NULL,
	"credit_bonus" integer DEFAULT 0 NOT NULL,
	"sort_order" integer NOT NULL,
	CONSTRAINT "levels_code_unique" UNIQUE("code"),
	CONSTRAINT "levels_sort_order_unique" UNIQUE("sort_order"),
	CONSTRAINT "levels_minimum_check" CHECK ("levels"."minimum_lifetime_points" >= 0 AND "levels"."credit_bonus" >= 0)
);
--> statement-breakpoint
CREATE TABLE "point_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"points" integer NOT NULL,
	"transaction_type" "point_transaction_type" NOT NULL,
	"event_type" text NOT NULL,
	"rule_version" integer DEFAULT 1 NOT NULL,
	"source_event_key" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"reverses_transaction_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "point_transactions_points_check" CHECK ("point_transactions"."points" <> 0),
	CONSTRAINT "point_transactions_reversal_check" CHECK (("point_transactions"."transaction_type" = 'reversal') = ("point_transactions"."reverses_transaction_id" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "level_achievements" ADD CONSTRAINT "level_achievements_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "level_achievements" ADD CONSTRAINT "level_achievements_level_id_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "point_transactions" ADD CONSTRAINT "point_transactions_reverses_transaction_id_point_transactions_id_fk" FOREIGN KEY ("reverses_transaction_id") REFERENCES "public"."point_transactions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "level_achievements_key" ON "level_achievements" USING btree ("user_id","level_id");--> statement-breakpoint
CREATE UNIQUE INDEX "point_transactions_source_key" ON "point_transactions" USING btree ("user_id","source_event_key");--> statement-breakpoint
CREATE UNIQUE INDEX "point_transactions_reverses_key" ON "point_transactions" USING btree ("reverses_transaction_id");--> statement-breakpoint
CREATE INDEX "point_transactions_user_idx" ON "point_transactions" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
INSERT INTO "levels" ("code", "name", "minimum_lifetime_points", "credit_bonus", "sort_order") VALUES
  ('level_1', 'Nível 1', 0, 0, 1),
  ('level_2', 'Nível 2', 100, 1, 2),
  ('level_3', 'Nível 3', 300, 1, 3),
  ('level_4', 'Nível 4', 700, 1, 4);
