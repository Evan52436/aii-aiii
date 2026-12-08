import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CharacterActions } from "@/components/character-actions";
import { Avatar } from "@/components/ui/avatar";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { getVisibleCharacter } from "@/lib/characters-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Character",
};

export default async function CharacterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

  const userId = await getCurrentUserId();
  const character = await getVisibleCharacter(id, userId);

  if (!character) {
    notFound();
  }

  return (
    <article className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar src={character.avatar_url} name={character.name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-3xl text-neutral-100 sm:text-4xl">
              {character.name}
            </h1>
            <span className="rounded-full border border-neutral-700 px-2.5 py-0.5 text-xs capitalize text-neutral-400">
              {character.visibility}
            </span>
          </div>
          {character.tagline ? (
            <p className="mt-2 text-lg leading-7 text-neutral-300">
              {character.tagline}
            </p>
          ) : null}
          {character.tags.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {character.tags.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-y border-neutral-800 py-4">
        <span title="Chat arrives in the next milestone">
          <Button
            type="button"
            disabled
            aria-label="Chat (available in the next milestone)"
            aria-describedby="chat-availability"
          >
            Chat
          </Button>
        </span>
        <span id="chat-availability" className="sr-only">
          Chat arrives in the next milestone.
        </span>
        {character.is_owner ? (
          <ButtonLink
            href={`/characters/${character.id}/edit`}
            variant="secondary"
          >
            Edit
          </ButtonLink>
        ) : null}
        <CharacterActions
          character={character}
          redirectAfterDelete
          showEdit={false}
        />
      </div>

      <Card className="mt-8 p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">About</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-neutral-300">
          {character.description || "No description yet."}
        </p>
      </Card>
    </article>
  );
}
