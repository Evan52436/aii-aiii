ALTER TABLE "personas" ADD COLUMN "call_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
-- Existing personas only had a display name. Use its first word as the short
-- name the character says, so "Iroha Natsume" becomes "Iroha" by default.
UPDATE "personas"
SET "call_name" = split_part(btrim("display_name"), ' ', 1)
WHERE "call_name" = '' AND btrim("display_name") <> '';
