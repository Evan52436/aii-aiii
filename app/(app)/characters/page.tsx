import { Users } from "lucide-react";
import type { Metadata } from "next";

import { CharacterBrowser } from "@/components/character-browser";
import { EmptyState } from "@/components/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUserId } from "@/lib/auth";
import { listOwnedCharacters } from "@/lib/characters-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Characters",
};

export default async function CharactersPage() {
  const userId = await getCurrentUserId();
  const characters = await listOwnedCharacters(userId);

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-neutral-400">My Characters</p>
          <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
            Your cast
          </h1>
          <p className="mt-2 max-w-xl leading-7 text-neutral-400">
            Everything you have written, whether it is public or private.
          </p>
        </div>
        <ButtonLink href="/create">New character</ButtonLink>
      </header>

      {characters.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Users}
            title="You have not created a character yet"
            description="Start with a name and a voice. You can edit everything later, and duplicate a character once you have one you like."
            action={<ButtonLink href="/create">Create a character</ButtonLink>}
          />
        </div>
      ) : (
        <CharacterBrowser characters={characters} mode="mine" />
      )}
    </div>
  );
}
