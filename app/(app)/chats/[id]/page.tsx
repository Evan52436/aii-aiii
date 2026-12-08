import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChatView } from "@/components/chat-view";
import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { getChatForUser } from "@/lib/chats-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Chat",
};

export default async function ChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

  const userId = await getCurrentUserId();
  const chat = await getChatForUser(id, userId);

  if (!chat) {
    notFound();
  }

  return (
    <ChatView
      chatId={chat.id}
      character={chat.character}
      initialMessages={chat.messages}
    />
  );
}
