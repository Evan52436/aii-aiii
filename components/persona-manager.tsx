"use client";

import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Tag } from "@/components/ui/tag";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { toFieldErrors } from "@/lib/character-schema";
import {
  personaInputSchema,
  USER_PERSONA_MAX_CHARS,
} from "@/lib/persona-schema";
import type { PersonaDto } from "@/lib/personas";
import { estimateTokens } from "@/lib/roleplay";

type EditorState =
  | { mode: "create" }
  | { mode: "edit"; persona: PersonaDto }
  | null;

export function PersonaManager({
  initialPersonas,
}: {
  initialPersonas: PersonaDto[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [personas, setPersonas] = useState(initialPersonas);
  const [editor, setEditor] = useState<EditorState>(null);

  async function makeDefault(persona: PersonaDto) {
    try {
      const response = await fetch(`/api/personas/${persona.id}/default`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Could not change the default persona.");
      }

      setPersonas((current) =>
        current.map((item) => ({
          ...item,
          is_default: item.id === persona.id,
        })),
      );
      toast.success(`${persona.name} is now the default persona.`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not change the default persona.",
      );
    }
  }

  async function remove(persona: PersonaDto) {
    const confirmed = window.confirm(
      `Delete "${persona.name}"? Chats using it fall back to your default persona.`,
    );
    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(`/api/personas/${persona.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Could not delete the persona.");
      }

      setPersonas((current) => {
        const remaining = current.filter((item) => item.id !== persona.id);
        if (!persona.is_default || remaining.length === 0) {
          return remaining;
        }
        // The server promotes the oldest remaining persona.
        return remaining.map((item, index) => ({
          ...item,
          is_default: index === 0,
        }));
      });
      toast.success(`${persona.name} deleted.`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete the persona.",
      );
    }
  }

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm leading-6 text-muted">
          Each persona is a different &quot;you&quot;. Pick one per chat.
        </p>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setEditor({ mode: "create" })}
        >
          <Plus className="size-4" aria-hidden="true" />
          New persona
        </Button>
      </div>

      {personas.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-border p-5 text-sm leading-6 text-muted">
          No personas yet. A chat falls back to a neutral &quot;User&quot; until
          you create one.
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-border rounded-xl border border-border">
          {personas.map((persona) => (
            <li
              key={persona.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-fg">{persona.name}</span>
                  {persona.is_default ? (
                    <Tag>Default</Tag>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-muted">
                  The character calls you{" "}
                  <span className="text-fg">
                    {persona.call_name ||
                      persona.display_name.split(/\s+/)[0]}
                  </span>
                  .
                </p>
                <p className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                  {persona.persona || "No description yet."}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1">
                {persona.is_default ? null : (
                  <Button
                    type="button"
                    variant="quiet"
                    onClick={() => makeDefault(persona)}
                    aria-label={`Make ${persona.name} the default persona`}
                  >
                    <Star className="size-4" aria-hidden="true" />
                    Default
                  </Button>
                )}
                <Button
                  type="button"
                  variant="quiet"
                  onClick={() => setEditor({ mode: "edit", persona })}
                  aria-label={`Edit ${persona.name}`}
                >
                  <Pencil className="size-4" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="quiet"
                  onClick={() => remove(persona)}
                  aria-label={`Delete ${persona.name}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <PersonaEditor
        key={
          editor?.mode === "edit"
            ? editor.persona.id
            : editor
              ? "new"
              : "closed"
        }
        editor={editor}
        onClose={() => setEditor(null)}
        onSaved={(persona) => {
          setPersonas((current) => {
            if (editor?.mode === "edit") {
              return current.map((item) =>
                item.id === persona.id ? persona : item,
              );
            }
            if (persona.is_default) {
              return [
                ...current.map((item) => ({ ...item, is_default: false })),
                persona,
              ];
            }
            return [...current, persona];
          });
          setEditor(null);
          router.refresh();
        }}
      />
    </div>
  );
}

function PersonaEditor({
  editor,
  onClose,
  onSaved,
}: {
  editor: EditorState;
  onClose: () => void;
  onSaved: (persona: PersonaDto) => void;
}) {
  const toast = useToast();
  const initial = editor?.mode === "edit" ? editor.persona : null;
  const [name, setName] = useState(initial?.name ?? "");
  const [displayName, setDisplayName] = useState(initial?.display_name ?? "");
  const [callName, setCallName] = useState(initial?.call_name ?? "");
  const [persona, setPersona] = useState(initial?.persona ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const personaTokens = estimateTokens(persona);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const parsed = personaInputSchema.safeParse({
      name,
      displayName,
      callName,
      persona,
    });
    if (!parsed.success) {
      const fields = toFieldErrors(parsed.error);
      setFieldErrors(fields);
      toast.error(Object.values(fields)[0] ?? "Check the highlighted fields.");
      return;
    }

    setPending(true);

    try {
      const url = initial ? `/api/personas/${initial.id}` : "/api/personas";
      const response = await fetch(url, {
        method: initial ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => null)) as
        | { persona?: PersonaDto; error?: string; fields?: Record<string, string> }
        | null;

      if (!response.ok || !data?.persona) {
        if (data?.fields) setFieldErrors(data.fields);
        toast.error(data?.error ?? "Could not save the persona.");
        return;
      }

      toast.success(initial ? "Persona saved." : "Persona created.");
      onSaved(data.persona);
    } catch {
      toast.error("The server did not answer. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={editor !== null}
      onClose={onClose}
      title={initial ? "Edit persona" : "New persona"}
      description="A label for the picker, the name the character knows, the short name it says, and the facts it should remember about you."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="persona-name" className="text-sm font-medium">
            Label
          </label>
          <Input
            id="persona-name"
            className="mt-2"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            placeholder="Mara"
            aria-invalid={fieldErrors.name ? true : undefined}
          />
          {fieldErrors.name ? (
            <p role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="persona-display-name" className="text-sm font-medium">
            Name in the story
          </label>
          <Input
            id="persona-display-name"
            className="mt-2"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={40}
            placeholder="Iroha Natsume"
            aria-invalid={fieldErrors.displayName ? true : undefined}
          />
          {fieldErrors.displayName ? (
            <p role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.displayName}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              The full name the character knows you by.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="persona-call-name" className="text-sm font-medium">
            Call name
          </label>
          <Input
            id="persona-call-name"
            className="mt-2"
            value={callName}
            onChange={(event) => setCallName(event.target.value)}
            maxLength={40}
            placeholder="Iroha"
            aria-invalid={fieldErrors.callName ? true : undefined}
          />
          {fieldErrors.callName ? (
            <p role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.callName}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              Short name or nickname the character says in dialogue. Leave blank
              to use the first word above.
            </p>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="persona-text" className="text-sm font-medium">
              About you
            </label>
            <span className="text-xs text-muted">
              {persona.length}/{USER_PERSONA_MAX_CHARS}
            </span>
          </div>
          <Textarea
            id="persona-text"
            className="mt-2"
            value={persona}
            onChange={(event) => setPersona(event.target.value)}
            maxLength={USER_PERSONA_MAX_CHARS}
            placeholder="A cartographer in her thirties who distrusts maps. You met Mara at the harbour two winters ago."
            aria-invalid={fieldErrors.persona ? true : undefined}
          />
          {fieldErrors.persona ? (
            <p role="alert" className="mt-1 text-xs text-muted">
              {fieldErrors.persona}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">
              About {personaTokens} tokens. Read once per chat, then cached.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Save persona"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
