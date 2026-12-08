"use client";

import { Loader2, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function StartChatButton({ characterId }: { characterId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = useState(false);

  async function startChat() {
    if (pending) {
      return;
    }

    setPending(true);

    try {
      const response = await fetch("/api/chats", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ character_id: characterId }),
      });
      const data = (await response.json().catch(() => null)) as
        | { chat?: { id?: string }; error?: string }
        | null;

      if (!response.ok || !data?.chat?.id) {
        throw new Error(data?.error ?? "Could not start the chat.");
      }

      router.push(`/chats/${data.chat.id}`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not start the chat.",
      );
      setPending(false);
    }
  }

  return (
    <Button type="button" onClick={startChat} disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Starting
        </>
      ) : (
        <>
          <MessageSquare className="size-4" aria-hidden="true" />
          Chat
        </>
      )}
    </Button>
  );
}
