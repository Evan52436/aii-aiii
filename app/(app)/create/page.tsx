import type { Metadata } from "next";

import { CharacterForm } from "@/components/character-form";

export const metadata: Metadata = {
  title: "Create a character",
};

export default function CreateCharacterPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <p className="text-sm text-neutral-400">Create</p>
        <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
          A new character
        </h1>
        <p className="mt-2 max-w-xl leading-7 text-neutral-400">
          The name and persona are required. Everything else can wait until
          later.
        </p>
      </header>

      <CharacterForm mode="create" />
    </div>
  );
}
