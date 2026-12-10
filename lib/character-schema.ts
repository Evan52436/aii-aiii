import { z } from "zod";

const emptyStringToUndefined = (value: unknown) => {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
};

const optionalHttpUrl = z.preprocess(
  emptyStringToUndefined,
  z
    .string()
    .trim()
    .url("Enter a valid URL.")
    .refine(
      (value) => /^https?:\/\//i.test(value),
      "Use an http:// or https:// URL.",
    )
    .optional(),
);

function normalizeTags(value: unknown) {
  const raw =
    typeof value === "string" ? value.split(",") : Array.isArray(value) ? value : value;

  if (!Array.isArray(raw)) {
    return raw;
  }

  const cleaned = raw
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set(cleaned));
}

const tagsSchema = z.preprocess(
  normalizeTags,
  z
    .array(
      z
        .string()
        .max(24, "Each tag must be 24 characters or fewer."),
    )
    .max(8, "Use up to 8 tags."),
);

export const characterPronounsSchema = z.enum([
  "she/her",
  "he/him",
  "they/them",
]);

export type CharacterPronouns = z.infer<typeof characterPronounsSchema>;

export const characterInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(80, "Name must be 80 characters or fewer."),
  pronouns: characterPronounsSchema.default("they/them"),
  tagline: z
    .string()
    .trim()
    .max(120, "Tagline must be 120 characters or fewer.")
    .default(""),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be 1000 characters or fewer.")
    .default(""),
  persona: z
    .string()
    .trim()
    .min(1, "Persona is required.")
    .max(4000, "Persona must be 4000 characters or fewer."),
  greeting: z
    .string()
    .trim()
    .max(1000, "Greeting must be 1000 characters or fewer.")
    .default(""),
  example_dialogue: z
    .string()
    .trim()
    .max(3000, "Example dialogue must be 3000 characters or fewer.")
    .default(""),
  avatar_url: optionalHttpUrl,
  tags: tagsSchema.default([]),
  visibility: z.enum(["private", "public"]).default("private"),
});

export type CharacterInput = z.infer<typeof characterInputSchema>;
export type CharacterVisibility = CharacterInput["visibility"];

const uuidSchema = z.string().uuid();

export function isUuid(value: string) {
  return uuidSchema.safeParse(value).success;
}

export function toFieldErrors(error: z.ZodError) {
  const fields: Record<string, string> = {};

  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fields[key]) {
      fields[key] = issue.message;
    }
  }

  return fields;
}
