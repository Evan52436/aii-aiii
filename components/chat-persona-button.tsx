"use client";

import { Check, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import type { PersonaSummary } from "@/lib/personas";
import { cn } from "@/lib/utils";

export function ChatPersonaButton({
  chatId,
  personas,
  current,
  onChange,
}: {
  chatId: string;
  personas: PersonaSummary[];
  current: PersonaSummary | null;
  onChange: (persona: PersonaSummary) => void;
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  async function choose(persona: PersonaSummary) {
    if (persona.id === current?.id) {
      setOpen(false);
      return;
    }

    setPending(persona.id);

    try {
      const response = await fetch(`/api/chats/${chatId}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ persona_id: persona.id }),
      });
      const data = (await response.json().catch(() => null)) as
        | { persona?: PersonaSummary; error?: string }
        | null;

      if (!response.ok || !data?.persona) {
        throw new Error(data?.error ?? "Could not switch the persona.");
      }

      onChange(data.persona);
      toast.success(`This chat now uses ${data.persona.name}.`);
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not switch the persona.",
      );
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="quiet"
        onClick={() => setOpen(true)}
        aria-label={
          current
            ? `You are ${current.call_name || current.display_name.split(/\s+/)[0]}. Change persona`
            : "Choose your persona"
        }
        aria-haspopup="dialog"
        className="min-h-11 rounded-full px-2.5 md:px-3"
      >
        <UserRound className="size-5" aria-hidden="true" />
        <span className="hidden max-w-28 truncate md:inline">
          {current?.name ?? "Persona"}
        </span>
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Who are you in this scene?"
        description="The character will use this persona's name and history for this chat."
      >
        {personas.length === 0 ? (
          <div>
            <p className="text-sm leading-6 text-muted">
              You have no personas yet. Create one in settings, then come back
              here to pick it.
            </p>
            <Link
              href="/settings"
              className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-neutral-700 px-4 text-sm font-semibold text-neutral-100 transition-colors hover:bg-neutral-800"
            >
              Open settings
            </Link>
          </div>
        ) : (
          <ul className="space-y-1">
            {personas.map((persona) => {
              const selected = persona.id === current?.id;

              return (
                <li key={persona.id}>
                  <button
                    type="button"
                    onClick={() => choose(persona)}
                    disabled={pending !== null}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-neutral-800 disabled:opacity-60",
                      selected && "bg-neutral-800",
                    )}
                    aria-pressed={selected}
                  >
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-neutral-600">
                      {selected ? (
                        <Check className="size-3.5" aria-hidden="true" />
                      ) : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-neutral-100">
                        {persona.name}
                      </span>
                      <span className="block text-xs text-neutral-400">
                        Called{" "}
                        {persona.call_name ||
                          persona.display_name.split(/\s+/)[0]}
                        {persona.persona ? " · has a description" : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-4 text-xs leading-5 text-neutral-400">
          Edit personas in{" "}
          <Link href="/settings" className="underline underline-offset-2">
            Settings
          </Link>
          .
        </p>
      </Modal>
    </>
  );
}
