CREATE TABLE "provider_unlocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"level_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"activated_at" timestamp with time zone,
	"grant_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provider_unlocks_activation_check" CHECK (("provider_unlocks"."activated_at" IS NULL) = ("provider_unlocks"."grant_id" IS NULL) AND "provider_unlocks"."expires_at" > "provider_unlocks"."created_at")
);
--> statement-breakpoint
ALTER TABLE "provider_unlocks" ADD CONSTRAINT "provider_unlocks_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_unlocks" ADD CONSTRAINT "provider_unlocks_level_id_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_unlocks" ADD CONSTRAINT "provider_unlocks_grant_id_entitlement_grants_id_fk" FOREIGN KEY ("grant_id") REFERENCES "public"."entitlement_grants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "provider_unlocks_user_level_key" ON "provider_unlocks" USING btree ("user_id","level_id");