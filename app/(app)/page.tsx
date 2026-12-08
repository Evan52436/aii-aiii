import { Users } from "lucide-react";
import type { Metadata } from "next";

import { CharacterBrowser } from "@/components/character-browser";
import { EmptyState } from "@/components/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUserId } from "@/lib/auth";
import { listVisibleCharacters } from "@/lib/characters-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Discover",
};

export default async function DiscoverPage() {
  const userId = await getCurrentUserId();
  const characters = await listVisibleCharacters(userId);

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-neutral-400">Discover</p>
          <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
            Characters
          </h1>
          <p className="mt-2 max-w-xl leading-7 text-neutral-400">
            Public characters and the ones you have written.
          </p>
        </div>
        <ButtonLink href="/create">New character</ButtonLink>
      </header>

      {characters.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Users}
            title="No characters yet"
            description="Write the first character. Give them a name, a voice, and a greeting, then they will appear here and in My Characters."
            action={<ButtonLink href="/create">Create a character</ButtonLink>}
          />
        </div>
      ) : (
        <CharacterBrowser characters={characters} mode="discover" />
      )}
    </div>
  );
}
