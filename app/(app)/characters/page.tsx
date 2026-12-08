import { Users } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "My characters",
};

export default function CharactersPage() {
  return (
    <div>
      <header className="max-w-2xl">
        <h1 className="font-serif text-3xl sm:text-4xl">My characters</h1>
        <p className="mt-2 leading-7 text-muted">
          The people you have written and keep close.
        </p>
      </header>

      <div className="mt-8">
        <EmptyState
          icon={Users}
          title="No characters yet"
          description="Your cast starts with one. Name a character, describe how they speak, and you are ready to talk."
          action={<ButtonLink href="/create">Create a character</ButtonLink>}
        />
      </div>
    </div>
  );
}
