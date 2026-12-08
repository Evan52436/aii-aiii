import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CharacterForm } from "@/components/character-form";
import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { getOwnedCharacter } from "@/lib/characters-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit character",
};

export default async function EditCharacterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

  const userId = await getCurrentUserId();
  const character = await getOwnedCharacter(id, userId);

  if (!character) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <p className="text-sm text-neutral-400">Edit</p>
        <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
          {character.name}
        </h1>
        <p className="mt-2 max-w-xl leading-7 text-neutral-400">
          Changes are saved to your database immediately.
        </p>
      </header>

      <CharacterForm mode="edit" initial={character} />
    </div>
  );
}
