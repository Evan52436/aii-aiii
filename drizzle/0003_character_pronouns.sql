ALTER TABLE "characters" ADD COLUMN "pronouns" text DEFAULT 'they/them' NOT NULL;--> statement-breakpoint
-- No pronoun field existed before, so infer a starting value from the text the
-- character already has. Anything ambiguous stays neutral and can be changed in
-- the character editor.
UPDATE "characters"
SET "pronouns" = CASE
	WHEN lower(coalesce("tagline", '') || ' ' || coalesce("description", '') || ' ' || coalesce("persona", '')) ~ '(^|[^a-z])(she|her|hers|girl|woman|female|lady)([^a-z]|$)'
		AND lower(coalesce("tagline", '') || ' ' || coalesce("description", '') || ' ' || coalesce("persona", '')) !~ '(^|[^a-z])(he|him|his|boy|man|male)([^a-z]|$)'
		THEN 'she/her'
	WHEN lower(coalesce("tagline", '') || ' ' || coalesce("description", '') || ' ' || coalesce("persona", '')) ~ '(^|[^a-z])(he|him|his|boy|man|male)([^a-z]|$)'
		AND lower(coalesce("tagline", '') || ' ' || coalesce("description", '') || ' ' || coalesce("persona", '')) !~ '(^|[^a-z])(she|her|hers|girl|woman|female|lady)([^a-z]|$)'
		THEN 'he/him'
	ELSE 'they/them'
END;
