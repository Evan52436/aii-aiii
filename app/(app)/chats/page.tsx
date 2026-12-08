import { ChevronRight, MessagesSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUserId } from "@/lib/auth";
import { listChatsForUser } from "@/lib/chats-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chats",
};

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export default async function ChatsPage() {
  const userId = await getCurrentUserId();
  const chats = await listChatsForUser(userId);

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-neutral-400">Chats</p>
          <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
            Your conversations
          </h1>
          <p className="mt-2 max-w-xl leading-7 text-neutral-400">
            Every chat you have started, with the latest reply on top.
          </p>
        </div>
        <ButtonLink href="/characters" variant="secondary">
          Find a character
        </ButtonLink>
      </header>

      {chats.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={MessagesSquare}
            title="No conversations yet"
            description="Open a character and press Chat. The greeting starts the scene, then every message is saved here."
            action={<ButtonLink href="/characters">See my characters</ButtonLink>}
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {chats.map((chat) => (
            <li key={chat.id}>
              <Link
                href={`/chats/${chat.id}`}
                className="flex items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-4 transition-colors hover:bg-neutral-800 md:gap-4 md:p-5"
              >
                <Avatar
                  src={chat.character.avatar_url}
                  name={chat.character.name}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="truncate font-serif text-lg text-neutral-100">
                      {chat.character.name}
                    </h2>
                    <time
                      dateTime={chat.updated_at}
                      className="shrink-0 text-xs text-neutral-500"
                    >
                      {dateFormatter.format(new Date(chat.updated_at))}
                    </time>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm leading-6 text-neutral-400">
                    {chat.last_message ||
                      chat.character.tagline ||
                      "No messages yet."}
                  </p>
                </div>
                <ChevronRight
                  className="size-4 shrink-0 text-neutral-500"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
