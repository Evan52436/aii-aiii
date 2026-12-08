"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { duplicateCharacterName, type CharacterDto } from "@/lib/characters";

type ApiError = {
  error?: string;
};

export function CharacterActions({
  character,
  redirectAfterDelete = false,
  compact = false,
  showEdit = true,
}: {
  character: CharacterDto;
  redirectAfterDelete?: boolean;
  compact?: boolean;
  showEdit?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function duplicateCharacter() {
    setDuplicating(true);

    try {
      const response = await fetch("/api/characters", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: duplicateCharacterName(character.name),
          tagline: character.tagline,
          description: character.description,
          persona: character.persona,
          greeting: character.greeting,
          example_dialogue: character.example_dialogue,
          avatar_url: character.avatar_url ?? "",
          tags: character.tags,
          visibility: character.visibility,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { character?: CharacterDto; error?: string }
        | null;
      const duplicated = data?.character;

      if (!response.ok || !duplicated) {
        throw new Error(data?.error ?? "Could not duplicate the character.");
      }

      toast.success("Character duplicated.");
      router.push(`/characters/${duplicated.id}`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not duplicate the character.",
      );
    } finally {
      setDuplicating(false);
    }
  }

  async function deleteCharacter() {
    setDeleting(true);

    try {
      const response = await fetch(`/api/characters/${character.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as ApiError | null;
        throw new Error(data?.error ?? "Could not delete the character.");
      }

      toast.success("Character deleted.");
      setDeleteOpen(false);

      if (redirectAfterDelete) {
        router.replace("/characters");
        router.refresh();
        return;
      }
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete the character.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const actionClass = compact ? "text-xs" : "text-sm";

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {character.is_owner && showEdit ? (
          <Link
            href={`/characters/${character.id}/edit`}
            className={`${actionClass} text-neutral-400 transition-colors hover:text-neutral-100`}
          >
            Edit
          </Link>
        ) : null}
        <button
          type="button"
          onClick={duplicateCharacter}
          disabled={duplicating}
          className={`${actionClass} text-neutral-400 transition-colors hover:text-neutral-100 disabled:opacity-50`}
        >
          {duplicating ? "Duplicating…" : "Duplicate"}
        </button>
        {character.is_owner ? (
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className={`${actionClass} text-neutral-400 transition-colors hover:text-neutral-100`}
          >
            Delete
          </button>
        ) : null}
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Delete ${character.name}?`}
        description="This removes the character permanently. This cannot be undone."
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setDeleteOpen(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={deleteCharacter}
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
