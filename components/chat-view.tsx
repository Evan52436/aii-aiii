"use client";

import { Loader2, Send } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type {
  ChatCharacterFullDto,
  ChatMessageDto,
} from "@/lib/chats";
import { cn } from "@/lib/utils";

export function ChatView({
  chatId,
  character,
  initialMessages,
}: {
  chatId: string;
  character: ChatCharacterFullDto;
  initialMessages: ChatMessageDto[];
}) {
  const toast = useToast();
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    bottomRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "end",
    });
  }, [messages.length, pending]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || pending) {
      return;
    }

    const optimistic: ChatMessageDto = {
      id: `pending-${Date.now()}`,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };

    setPending(true);
    setInput("");
    setMessages((current) => [...current, optimistic]);

    try {
      const response = await fetch(`/api/chats/${chatId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            user_message?: ChatMessageDto;
            reply?: ChatMessageDto;
            error?: string;
          }
        | null;

      if (!response.ok || !data?.user_message || !data.reply) {
        throw new Error(data?.error ?? "Could not send the message.");
      }

      const savedUserMessage = data.user_message;
      const savedReply = data.reply;

      setMessages((current) => [
        ...current.filter((message) => message.id !== optimistic.id),
        savedUserMessage,
        savedReply,
      ]);
      inputRef.current?.focus();
    } catch (error) {
      setMessages((current) =>
        current.filter((message) => message.id !== optimistic.id),
      );
      setInput(content);
      toast.error(
        error instanceof Error ? error.message : "Could not send the message.",
      );
    } finally {
      setPending(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-17rem)] min-h-[28rem] max-w-3xl flex-col md:h-[calc(100dvh-8rem)]">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            src={character.avatar_url}
            name={character.name}
            size="sm"
          />
          <div className="min-w-0">
            <h1 className="truncate font-serif text-2xl text-neutral-100">
              {character.name}
            </h1>
            <Link
              href={`/characters/${character.id}`}
              className="text-xs text-neutral-400 transition-colors hover:text-neutral-100"
            >
              View character
            </Link>
          </div>
        </div>
        <Link
          href="/chats"
          className="text-sm text-neutral-400 transition-colors hover:text-neutral-100"
        >
          All chats
        </Link>
      </header>

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div
          role="log"
          aria-live="polite"
          aria-busy={pending}
          aria-label={`Conversation with ${character.name}`}
          className="flex-1 space-y-4 overflow-y-auto p-4 md:p-5"
        >
          {messages.length === 0 ? (
            <div className="grid h-full place-items-center px-4 text-center">
              <div>
                <p className="font-serif text-xl text-neutral-100">
                  Start the scene
                </p>
                <p className="mt-1 text-sm text-neutral-400">
                  Send the first message to {character.name}.
                </p>
              </div>
            </div>
          ) : null}

          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex gap-2.5",
                message.role === "user" ? "justify-end" : "justify-start",
              )}
            >
              {message.role === "assistant" ? (
                <Avatar
                  src={character.avatar_url}
                  name={character.name}
                  size="sm"
                  className="mt-1"
                />
              ) : null}
              <div
                className={cn(
                  "max-w-[85%] sm:max-w-[75%]",
                  message.role === "user" ? "text-right" : "text-left",
                )}
              >
                <p className="mb-1 text-xs text-neutral-400">
                  {message.role === "user" ? "You" : character.name}
                </p>
                <div
                  className={cn(
                    "whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-6",
                    message.role === "user"
                      ? "bg-neutral-100 text-neutral-950"
                      : "bg-neutral-800 text-neutral-100",
                  )}
                >
                  {message.content}
                </div>
              </div>
            </div>
          ))}

          {pending ? (
            <div
              role="status"
              className="flex items-center gap-2.5 text-sm text-neutral-400"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {character.name} is thinking…
            </div>
          ) : null}

          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={sendMessage}
          className="border-t border-neutral-800 p-3 md:p-4"
        >
          <div className="flex items-end gap-2">
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              maxLength={4000}
              disabled={pending}
              aria-label="Message"
              placeholder={`Message ${character.name}…`}
              className="min-h-[52px] flex-1 resize-none"
            />
            <Button
              type="submit"
              disabled={pending || input.trim().length === 0}
              aria-label="Send message"
              className="h-[52px] px-4"
            >
              {pending ? (
                <Loader2
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Send className="size-4" aria-hidden="true" />
              )}
              <span className="sr-only sm:not-sr-only">
                {pending ? "Sending" : "Send"}
              </span>
            </Button>
          </div>
          <p className="mt-2 text-right text-[11px] text-neutral-500">
            {input.length} / 4000
          </p>
        </form>
      </Card>
    </div>
  );
}
