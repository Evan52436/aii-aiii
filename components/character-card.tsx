"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { CharacterActions } from "@/components/character-actions";
import { Avatar } from "@/components/ui/avatar";
import { Tag } from "@/components/ui/tag";
import type { CharacterDto } from "@/lib/characters";

export function CharacterCard({ character }: { character: CharacterDto }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-neutral-800 bg-neutral-900 p-4 transition-colors hover:bg-neutral-800">
      <div className="flex items-start gap-3">
        <Avatar src={character.avatar_url} name={character.name} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/characters/${character.id}`}
              className="font-serif text-lg leading-tight text-neutral-100 hover:underline"
            >
              {character.name}
            </Link>
            <span className="shrink-0 rounded-full border border-neutral-700 px-2 py-0.5 text-[11px] capitalize text-neutral-400">
              {character.visibility}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-sm leading-5 text-neutral-400">
            {character.tagline || "No tagline yet."}
          </p>
        </div>
      </div>

      {character.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {character.tags.slice(0, 3).map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
          {character.tags.length > 3 ? (
            <Tag>+{character.tags.length - 3}</Tag>
          ) : null}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-800 pt-3">
        <Link
          href={`/characters/${character.id}`}
          className="inline-flex items-center gap-1 text-sm text-neutral-400 transition-colors hover:text-neutral-100"
        >
          Open
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
        <CharacterActions character={character} compact />
      </div>
    </article>
  );
}
