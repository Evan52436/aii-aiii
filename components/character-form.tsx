"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tag } from "@/components/ui/tag";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import {
  characterInputSchema,
  toFieldErrors,
  type CharacterPronouns,
  type CharacterVisibility,
} from "@/lib/character-schema";
import type { CharacterDto } from "@/lib/characters";
import { estimateTokens } from "@/lib/roleplay";

type FormValues = {
  name: string;
  pronouns: CharacterPronouns;
  tagline: string;
  description: string;
  persona: string;
  greeting: string;
  exampleDialogue: string;
  avatarUrl: string;
  tags: string;
  visibility: CharacterVisibility;
};

function initialValues(initial?: CharacterDto): FormValues {
  return {
    name: initial?.name ?? "",
    pronouns: initial?.pronouns ?? "they/them",
    tagline: initial?.tagline ?? "",
    description: initial?.description ?? "",
    persona: initial?.persona ?? "",
    greeting: initial?.greeting ?? "",
    exampleDialogue: initial?.example_dialogue ?? "",
    avatarUrl: initial?.avatar_url ?? "",
    tags: initial?.tags.join(", ") ?? "",
    visibility: initial?.visibility ?? "private",
  };
}

function describedBy(id: string, error?: string, hint?: string) {
  const ids: string[] = [];
  if (hint) ids.push(`${id}-hint`);
  if (error) ids.push(`${id}-error`);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

function countSentences(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const matches = trimmed.match(/[^.!?…]+[.!?…]+(?:["'”’*)]*)?/g);
  return matches ? matches.length : 1;
}

function tagPreview(value: string) {
  return Array.from(
    new Set(
      value
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ).slice(0, 8);
}

function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-neutral-200">
          {label}
          {required ? (
            <span className="ml-1 text-neutral-500" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {error ? (
          <span id={`${id}-error`} className="text-xs text-neutral-300">
            {error}
          </span>
        ) : null}
      </div>
      <div className="mt-1.5">{children}</div>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs leading-5 text-neutral-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function CharacterForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: CharacterDto;
}) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<FormValues>(() => initialValues(initial));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const personaTokens = estimateTokens(values.persona);
  const greetingSentences = countSentences(values.greeting);
  const previewTags = tagPreview(values.tags);
  const hasErrors = Object.keys(fieldErrors).length > 0;

  function updateValue<K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const parsed = characterInputSchema.safeParse({
      name: values.name,
      pronouns: values.pronouns,
      tagline: values.tagline,
      description: values.description,
      persona: values.persona,
      greeting: values.greeting,
      example_dialogue: values.exampleDialogue,
      avatar_url: values.avatarUrl,
      tags: values.tags,
      visibility: values.visibility,
    });

    if (!parsed.success) {
      const fields = toFieldErrors(parsed.error);
      setFieldErrors(fields);
      const firstField = Object.keys(fields)[0];
      if (firstField) {
        document.getElementById(firstField)?.focus();
      }
      toast.error(firstField ? fields[firstField] : "Check the highlighted fields.");
      return;
    }

    setPending(true);

    try {
      const endpoint =
        mode === "create"
          ? "/api/characters"
          : `/api/characters/${initial?.id ?? ""}`;
      const response = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            character?: CharacterDto;
            error?: string;
            fields?: Record<string, string>;
          }
        | null;

      if (!response.ok || !data?.character) {
        if (data?.fields) {
          setFieldErrors(data.fields);
          const firstField = Object.keys(data.fields)[0];
          if (firstField) {
            document.getElementById(firstField)?.focus();
          }
        }
        toast.error(data?.error ?? "Could not save the character.");
        return;
      }

      toast.success(
        mode === "create" ? "Character created." : "Character updated.",
      );
      router.push(`/characters/${data.character.id}`);
      router.refresh();
    } catch {
      toast.error("The server did not answer. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {hasErrors ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Check the highlighted fields and try again.
        </div>
      ) : null}

      <Card className="p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">Basics</h2>
        <p className="mt-1 text-sm text-neutral-400">
          The name and description people see when they meet this character.
        </p>

        <div className="mt-5 space-y-5">
          <Field id="name" label="Name" error={fieldErrors.name} required>
            <Input
              id="name"
              value={values.name}
              onChange={(event) => updateValue("name", event.target.value)}
              maxLength={80}
              autoComplete="off"
              aria-invalid={fieldErrors.name ? true : undefined}
              aria-describedby={describedBy("name", fieldErrors.name)}
              placeholder="Mara Vale"
            />
          </Field>

          <Field
            id="pronouns"
            label="Pronouns"
            error={fieldErrors.pronouns}
            hint="Used for narration in italic actions. The character still speaks in first person."
          >
            <select
              id="pronouns"
              value={values.pronouns}
              onChange={(event) =>
                updateValue(
                  "pronouns",
                  event.target.value as CharacterPronouns,
                )
              }
              aria-invalid={fieldErrors.pronouns ? true : undefined}
              aria-describedby={describedBy(
                "pronouns",
                fieldErrors.pronouns,
                "hint",
              )}
              className="h-11 w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3 text-sm text-neutral-100"
            >
              <option value="she/her">She / her</option>
              <option value="he/him">He / him</option>
              <option value="they/them">They / them</option>
            </select>
          </Field>

          <Field
            id="tagline"
            label="Tagline"
            error={fieldErrors.tagline}
            hint="One short line. Optional."
          >
            <Input
              id="tagline"
              value={values.tagline}
              onChange={(event) => updateValue("tagline", event.target.value)}
              maxLength={120}
              aria-invalid={fieldErrors.tagline ? true : undefined}
              aria-describedby={describedBy("tagline", fieldErrors.tagline, "hint")}
              placeholder="A cartographer who maps places that do not exist."
            />
          </Field>

          <Field
            id="description"
            label="Description"
            error={fieldErrors.description}
            hint="Shown on the character page. Optional."
          >
            <Textarea
              id="description"
              value={values.description}
              onChange={(event) => updateValue("description", event.target.value)}
              maxLength={1000}
              rows={4}
              aria-invalid={fieldErrors.description ? true : undefined}
              aria-describedby={describedBy("description", fieldErrors.description, "hint")}
              placeholder="A quiet traveler with a dry sense of humor."
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">Voice</h2>
        <p className="mt-1 text-sm text-neutral-400">
          The private instructions the model follows and the first thing it says.
        </p>

        <div className="mt-5 space-y-5">
          <Field
            id="persona"
            label="Persona"
            error={fieldErrors.persona}
            required
            hint="Describe personality, background and how they speak. Keep it focused."
          >
            <Textarea
              id="persona"
              value={values.persona}
              onChange={(event) => updateValue("persona", event.target.value)}
              maxLength={4000}
              rows={8}
              aria-invalid={fieldErrors.persona ? true : undefined}
              aria-describedby={describedBy("persona", fieldErrors.persona, "hint")}
              placeholder="Mara is patient and observant. She speaks in short, precise sentences, but softens when someone is lost."
            />
            <p className="mt-1.5 text-right text-xs text-neutral-400">
              ≈ {personaTokens} tokens <span className="text-neutral-500">(chars / 4)</span>
            </p>
          </Field>

          <Field
            id="greeting"
            label="Greeting"
            error={fieldErrors.greeting}
            hint="The first message in every chat. Keep it 2-4 sentences."
          >
            <Textarea
              id="greeting"
              value={values.greeting}
              onChange={(event) => updateValue("greeting", event.target.value)}
              maxLength={1000}
              rows={5}
              aria-invalid={fieldErrors.greeting ? true : undefined}
              aria-describedby={describedBy("greeting", fieldErrors.greeting, "hint")}
              placeholder="*She looks up from the map spread across the table.* You are late. Or early, depending on which road you took."
            />
            {greetingSentences > 4 ? (
              <p className="mt-1.5 text-xs text-neutral-400">
                This greeting is {greetingSentences} sentences. 2–4 is recommended.
              </p>
            ) : null}
          </Field>

          <Field
            id="example_dialogue"
            label="Example dialogue"
            error={fieldErrors.example_dialogue}
            hint={
              <>
                Write short examples (2-4 sentences each). The AI copies their
                length and style. Use the format <code>{"{{user}}: ..."}</code> /{" "}
                <code>{"{{char}}: ..."}</code>.
              </>
            }
          >
            <Textarea
              id="example_dialogue"
              value={values.exampleDialogue}
              onChange={(event) =>
                updateValue("exampleDialogue", event.target.value)
              }
              maxLength={3000}
              rows={7}
              aria-invalid={fieldErrors.example_dialogue ? true : undefined}
              aria-describedby={describedBy("example_dialogue", fieldErrors.example_dialogue, "hint")}
              placeholder={`{{user}}: I didn't expect to see you here.\n{{char}}: *She glances up, a little surprised.* Neither did I. You're early.`}
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">Presentation</h2>
        <p className="mt-1 text-sm text-neutral-400">
          Optional details for the character card.
        </p>

        <div className="mt-5 space-y-5">
          <Field
            id="avatar_url"
            label="Avatar URL"
            error={fieldErrors.avatar_url}
            hint="Paste an https:// image URL. File uploads are not available yet."
          >
            <Input
              id="avatar_url"
              type="url"
              value={values.avatarUrl}
              onChange={(event) => updateValue("avatarUrl", event.target.value)}
              aria-invalid={fieldErrors.avatar_url ? true : undefined}
              aria-describedby={describedBy("avatar_url", fieldErrors.avatar_url, "hint")}
              placeholder="https://example.com/mara.jpg"
            />
          </Field>

          <Field
            id="tags"
            label="Tags"
            error={fieldErrors.tags}
            hint="Comma separated, up to 8. Tags are saved lowercase."
          >
            <Input
              id="tags"
              value={values.tags}
              onChange={(event) => updateValue("tags", event.target.value)}
              aria-invalid={fieldErrors.tags ? true : undefined}
              aria-describedby={describedBy("tags", fieldErrors.tags, "hint")}
              placeholder="mystery, slow burn, traveler"
            />
            {previewTags.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {previewTags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
            ) : null}
          </Field>

          <Field
            id="visibility"
            label="Visibility"
            error={fieldErrors.visibility}
            hint="Public characters appear in Discover. Private ones only appear in My Characters."
          >
            <select
              id="visibility"
              value={values.visibility}
              onChange={(event) =>
                updateValue(
                  "visibility",
                  event.target.value as CharacterVisibility,
                )
              }
              aria-invalid={fieldErrors.visibility ? true : undefined}
              aria-describedby={describedBy("visibility", fieldErrors.visibility, "hint")}
              className="h-11 w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3 text-sm text-neutral-100"
            >
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </Field>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <ButtonLink
          href={initial ? `/characters/${initial.id}` : "/characters"}
          variant="secondary"
        >
          Cancel
        </ButtonLink>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Saving
            </>
          ) : mode === "create" ? (
            "Create character"
          ) : (
            "Save changes"
          )}
        </Button>
      </div>

      <p className="text-right text-xs text-neutral-500">
        <Link href="/characters" className="hover:text-neutral-300">
          Back to My Characters
        </Link>
      </p>
    </form>
  );
}
