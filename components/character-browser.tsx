"use client";

import { Search, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { CharacterCard } from "@/components/character-card";
import { Input } from "@/components/ui/input";
import type { CharacterDto } from "@/lib/characters";

export function CharacterBrowser({
  characters,
  mode,
}: {
  characters: CharacterDto[];
  mode: "discover" | "mine";
}) {
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  const tags = useMemo(
    () => Array.from(new Set(characters.flatMap((character) => character.tags))).sort(),
    [characters],
  );

  const filtered = useMemo(
    () =>
      characters.filter((character) => {
        const matchesName =
          deferredQuery.length === 0 ||
          character.name.toLowerCase().includes(deferredQuery);
        const matchesTag = activeTag === null || character.tags.includes(activeTag);
        return matchesName && matchesTag;
      }),
    [activeTag, characters, deferredQuery],
  );

  const hasFilters = query.trim().length > 0 || activeTag !== null;

  function clearFilters() {
    setQuery("");
    setActiveTag(null);
  }

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={mode === "mine" ? "Search my characters" : "Search characters"}
            aria-label="Search characters by name"
            className="pl-9 pr-9"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <p className="text-sm text-neutral-400" aria-live="polite">
          {filtered.length} of {characters.length}
        </p>
      </div>

      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by tag">
          <button
            type="button"
            onClick={() => setActiveTag(null)}
            aria-pressed={activeTag === null}
            className={
              activeTag === null
                ? "rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-950"
                : "rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-neutral-800"
            }
          >
            All
          </button>
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              aria-pressed={activeTag === tag}
              className={
                activeTag === tag
                  ? "rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-950"
                  : "rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-neutral-800"
              }
            >
              {tag}
            </button>
          ))}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-800 bg-neutral-900 px-6 py-12 text-center">
          <h2 className="font-serif text-2xl text-neutral-100">
            No characters match
          </h2>
          <p className="mt-2 text-sm text-neutral-400">
            Try a different name or clear the filters.
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl border border-neutral-700 px-4 py-2 text-sm text-neutral-100 transition-colors hover:bg-neutral-800"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((character) => (
            <CharacterCard key={character.id} character={character} />
          ))}
        </div>
      )}
    </div>
  );
}
