"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { toFieldErrors } from "@/lib/character-schema";
import { estimateTokens } from "@/lib/roleplay";
import {
  USER_PERSONA_MAX_CHARS,
  userSettingsInputSchema,
} from "@/lib/settings-schema";

export function UserPersonaForm({
  initialDisplayName,
  initialPersona,
}: {
  initialDisplayName: string;
  initialPersona: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [persona, setPersona] = useState(initialPersona);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const personaTokens = estimateTokens(persona);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const parsed = userSettingsInputSchema.safeParse({ displayName, persona });
    if (!parsed.success) {
      const fields = toFieldErrors(parsed.error);
      setFieldErrors(fields);
      toast.error(Object.values(fields)[0] ?? "Check the highlighted fields.");
      return;
    }

    setPending(true);

    try {
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => null)) as
        | { settings?: { displayName: string; persona: string }; error?: string; fields?: Record<string, string> }
        | null;

      if (!response.ok || !data?.settings) {
        if (data?.fields) setFieldErrors(data.fields);
        toast.error(data?.error ?? "Could not save your persona.");
        return;
      }

      setDisplayName(data.settings.displayName);
      setPersona(data.settings.persona);
      toast.success("Persona saved. New replies will use it.");
      router.refresh();
    } catch {
      toast.error("The server did not answer. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
      <div>
        <label htmlFor="displayName" className="text-sm font-medium">
          Your name
        </label>
        <p id="displayName-hint" className="mt-1 text-xs leading-5 text-muted">
          The character uses this name when it talks to you.
        </p>
        <Input
          id="displayName"
          name="displayName"
          className="mt-2"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          maxLength={40}
          placeholder="Ada"
          aria-invalid={fieldErrors.displayName ? true : undefined}
          aria-describedby="displayName-hint"
        />
        {fieldErrors.displayName ? (
          <p role="alert" className="mt-1 text-xs text-neutral-300">
            {fieldErrors.displayName}
          </p>
        ) : null}
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="persona" className="text-sm font-medium">
            About you
          </label>
          <span className="text-xs text-muted">
            {persona.length}/{USER_PERSONA_MAX_CHARS}
          </span>
        </div>
        <p id="persona-hint" className="mt-1 text-xs leading-5 text-muted">
          A few facts the character should keep in mind: who you are, what you
          look like, how you know each other. Written from the character&apos;s
          point of view.
        </p>
        <Textarea
          id="persona"
          name="persona"
          className="mt-2"
          value={persona}
          onChange={(event) => setPersona(event.target.value)}
          maxLength={USER_PERSONA_MAX_CHARS}
          placeholder="A cartographer in her thirties who distrusts maps. You met Mara at the harbour two winters ago."
          aria-invalid={fieldErrors.persona ? true : undefined}
          aria-describedby="persona-hint"
        />
        {fieldErrors.persona ? (
          <p role="alert" className="mt-1 text-xs text-neutral-300">
            {fieldErrors.persona}
          </p>
        ) : (
          <p className="mt-1 text-xs text-muted">
            About {personaTokens} tokens. This is read once per chat, so it does
            not slow down later replies.
          </p>
        )}
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save persona"}
      </Button>
    </form>
  );
}
