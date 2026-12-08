import { MessagesSquare } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/empty-state";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Chats",
};

export default function ChatsPage() {
  return (
    <div>
      <header className="max-w-2xl">
        <h1 className="font-serif text-3xl sm:text-4xl">Chats</h1>
        <p className="mt-2 leading-7 text-muted">
          Every conversation you have started, grouped by character.
        </p>
      </header>

      <div className="mt-8">
        <EmptyState
          icon={MessagesSquare}
          title="No conversations yet"
          description="Once a character exists, start a chat and it will show up here with its full history."
          action={
            <ButtonLink href="/characters" variant="secondary">
              See my characters
            </ButtonLink>
          }
        />
      </div>
    </div>
  );
}
