CREATE TABLE "personas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"display_name" text DEFAULT '' NOT NULL,
	"persona" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chats" ADD COLUMN "persona_id" uuid;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "default_persona_id" uuid;--> statement-breakpoint
INSERT INTO "personas" ("user_id", "name", "display_name", "persona")
SELECT
	u."id",
	'Me',
	COALESCE(NULLIF(BTRIM(us."display_name"), ''), NULLIF(BTRIM(u."display_name"), ''), 'User'),
	COALESCE(us."user_persona", '')
FROM "users" u
LEFT JOIN "user_settings" us ON us."user_id" = u."id"
WHERE NOT EXISTS (
	SELECT 1 FROM "personas" p WHERE p."user_id" = u."id"
);
--> statement-breakpoint
UPDATE "user_settings" us
SET "default_persona_id" = p."id"
FROM "personas" p
WHERE p."user_id" = us."user_id"
	AND us."default_persona_id" IS NULL;
--> statement-breakpoint
UPDATE "chats" c
SET "persona_id" = us."default_persona_id"
FROM "user_settings" us
WHERE us."user_id" = c."user_id"
	AND c."persona_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "personas_user_idx" ON "personas" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_default_persona_id_personas_id_fk" FOREIGN KEY ("default_persona_id") REFERENCES "public"."personas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" DROP COLUMN "display_name";--> statement-breakpoint
ALTER TABLE "user_settings" DROP COLUMN "user_persona";
