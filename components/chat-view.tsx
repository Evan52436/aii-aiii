"use client";

import { ChevronLeft, Loader2, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { ChatPersonaButton } from "@/components/chat-persona-button";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { ChatCharacterFullDto, ChatMessageDto } from "@/lib/chats";
import type { PersonaSummary } from "@/lib/personas";
import { parseRichText } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

/** Renders *italic* and **bold** spans without injecting HTML. */
function RichText({ text }: { text: string }) {
  return (
    <>
      {parseRichText(text).map((token, index) => {
        if (token.kind === "bold") {
          return (
            <strong key={index} className="font-semibold text-neutral-100">
              {token.value}
            </strong>
          );
        }
        if (token.kind === "italic") {
          return (
            <em key={index} className="italic">
              {token.value}
            </em>
          );
        }
        return <span key={index}>{token.value}</span>;
      })}
    </>
  );
}

export function ChatView({
  chatId,
  character,
  initialMessages,
  initialPersona,
  personas,
}: {
  chatId: string;
  character: ChatCharacterFullDto;
  initialMessages: ChatMessageDto[];
  initialPersona: PersonaSummary | null;
  personas: PersonaSummary[];
}) {
  const toast = useToast();
  const [messages, setMessages] = useState(initialMessages);
  const [persona, setPersona] = useState(initialPersona);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ChatMessageDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const longPressTimer = useRef<number | null>(null);
  const longPressStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    const root = document.documentElement;

    if (!viewport) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = root.style.overflow;

    const update = () => {
      if (viewport.height <= 0) {
        return;
      }
      root.style.setProperty("--chat-height", `${viewport.height}px`);
      root.style.setProperty("--chat-top", `${viewport.offsetTop}px`);
    };

    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    root.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      root.style.removeProperty("--chat-height");
      root.style.removeProperty("--chat-top");
      root.style.overflow = previousRootOverflow;
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    bottomRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "end",
    });
  }, [messages.length, pending]);

  useEffect(() => {
    const element = inputRef.current;
    if (!element) {
      return;
    }
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [input]);

  useEffect(() => {
    return () => cancelLongPress();
  }, []);

  function cancelLongPress() {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    longPressStart.current = null;
  }

  function startLongPress(
    event: ReactPointerEvent<HTMLDivElement>,
    message: ChatMessageDto,
  ) {
    if (pending || deleting || message.id.startsWith("pending-")) {
      return;
    }
    if (event.button !== 0) {
      return;
    }

    const target = event.target;
    if (target instanceof Element && target.closest("button, a")) {
      return;
    }

    cancelLongPress();
    longPressStart.current = { x: event.clientX, y: event.clientY };
    longPressTimer.current = window.setTimeout(() => {
      longPressTimer.current = null;
      longPressStart.current = null;
      setDeleteTarget(message);
    }, 550);
  }

  function trackLongPress(event: ReactPointerEvent<HTMLDivElement>) {
    const start = longPressStart.current;
    if (!start) {
      return;
    }
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) {
      cancelLongPress();
    }
  }

  function openMessageActions(
    event: ReactMouseEvent<HTMLDivElement>,
    message: ChatMessageDto,
  ) {
    if (pending || deleting || message.id.startsWith("pending-")) {
      return;
    }
    event.preventDefault();
    cancelLongPress();
    setDeleteTarget(message);
  }

  async function confirmDelete() {
    const target = deleteTarget;
    if (!target || deleting) {
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch(
        `/api/chats/${chatId}/messages/${target.id}`,
        { method: "DELETE" },
      );
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        throw new Error(data?.error ?? "Could not delete the message.");
      }

      setMessages((current) =>
        current.filter((message) => message.id !== target.id),
      );
      setDeleteTarget(null);
      toast.success("Message deleted.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not delete the message.",
      );
    } finally {
      setDeleting(false);
    }
  }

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
      window.setTimeout(() => inputRef.current?.focus(), 0);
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
    <div
      className="fixed inset-x-0 flex flex-col overscroll-none bg-neutral-950 md:left-[76px]"
      style={{
        top: "var(--chat-top, 0px)",
        height: "var(--chat-height, 100dvh)",
      }}
    >
      <header className="grid h-16 shrink-0 grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-2 border-b border-neutral-800 px-2 md:h-[72px] md:px-4">
        <Link
          href="/chats"
          aria-label="Back to chats"
          className="grid size-11 place-items-center rounded-full text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Link>

        <Link
          href={`/characters/${character.id}`}
          className="mx-auto flex min-w-0 items-center gap-2.5 rounded-full px-2 py-1 transition-colors hover:bg-neutral-900"
        >
          <Avatar src={character.avatar_url} name={character.name} size="sm" />
          <span className="min-w-0">
            <span className="block truncate font-serif text-lg leading-tight text-neutral-100 md:text-xl">
              {character.name}
            </span>
            <span className="block truncate text-xs leading-tight text-neutral-400">
              View character
            </span>
          </span>
        </Link>

        <ChatPersonaButton
          chatId={chatId}
          personas={personas}
          current={persona}
          onChange={setPersona}
        />
      </header>

      <div
        role="log"
        aria-live="polite"
        aria-busy={pending}
        aria-label={`Conversation with ${character.name}`}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 md:px-6 md:py-8">
          {messages.length === 0 ? (
            <div className="grid min-h-[50dvh] place-items-center px-4 text-center">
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

          {messages.map((message) => {
            const isUser = message.role === "user";

            return (
              <div
                key={message.id}
                className={cn(
                  "message-longpress group flex gap-2.5",
                  isUser ? "justify-end" : "justify-start",
                )}
                onPointerDown={(event) => startLongPress(event, message)}
                onPointerMove={trackLongPress}
                onPointerUp={cancelLongPress}
                onPointerCancel={cancelLongPress}
                onPointerLeave={cancelLongPress}
                onContextMenu={(event) => openMessageActions(event, message)}
              >
                {isUser ? null : (
                  <Avatar
                    src={character.avatar_url}
                    name={character.name}
                    size="sm"
                    className="mt-0.5"
                  />
                )}

                <div
                  className={cn(
                    "relative min-w-0",
                    isUser
                      ? "max-w-[85%] sm:max-w-[75%]"
                      : "max-w-[88%] sm:max-w-[78%]",
                  )}
                >
                  {isUser ? null : (
                    <p className="mb-1 text-xs font-medium text-neutral-400">
                      {character.name}
                    </p>
                  )}
                  <div
                    className={cn(
                      "whitespace-pre-wrap break-words text-[15px] leading-7",
                      isUser
                        ? "rounded-2xl rounded-br-md bg-neutral-800 px-4 py-2.5 text-neutral-100"
                        : "text-neutral-200",
                    )}
                  >
                    <RichText text={message.content} />
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(message)}
                    disabled={pending || deleting}
                    aria-label={
                      isUser
                        ? "Delete your message"
                        : `Delete ${character.name}'s message`
                    }
                    className={cn(
                      "absolute z-10 hidden size-11 place-items-center rounded-full border border-neutral-800 bg-bg text-neutral-500 opacity-0 transition-opacity hover:text-neutral-100 group-hover:opacity-100 focus-visible:opacity-100 md:grid",
                      isUser ? "-left-12 top-0" : "-right-12 top-6",
                    )}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}

          {pending ? (
            <div className="flex items-start gap-2.5">
              <Avatar
                src={character.avatar_url}
                name={character.name}
                size="sm"
                className="mt-0.5"
              />
              <div className="flex h-10 items-center gap-1 rounded-full bg-neutral-800 px-4">
                <span className="size-1.5 rounded-full bg-neutral-400 motion-safe:animate-pulse" />
                <span className="size-1.5 rounded-full bg-neutral-400 [animation-delay:150ms] motion-safe:animate-pulse" />
                <span className="size-1.5 rounded-full bg-neutral-400 [animation-delay:300ms] motion-safe:animate-pulse" />
                <span className="sr-only">{character.name} is thinking…</span>
              </div>
            </div>
          ) : null}

          <div ref={bottomRef} />
        </div>
      </div>

      <form
        onSubmit={sendMessage}
        className="shrink-0 border-t border-neutral-800 bg-neutral-950 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:px-6 md:pb-5 md:pt-4"
      >
        <div className="mx-auto w-full max-w-3xl">
          <label htmlFor="chat-message" className="sr-only">
            Message {character.name}
          </label>
          <div className="flex items-end gap-2 rounded-[1.75rem] border border-neutral-700 bg-neutral-900 p-1.5 pl-4 transition-colors focus-within:border-neutral-500 focus-within:ring-1 focus-within:ring-neutral-400">
            <Textarea
              ref={inputRef}
              id="chat-message"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              maxLength={4000}
              disabled={pending}
              placeholder={`Message ${character.name}…`}
              className="max-h-40 min-h-11 min-w-0 flex-1 resize-none rounded-none border-0 bg-transparent px-0 py-2.5 text-[15px] leading-6 placeholder:text-neutral-400 focus-visible:outline-none disabled:opacity-60"
            />
            <Button
              type="submit"
              disabled={pending || input.trim().length === 0}
              aria-label={pending ? `Waiting for ${character.name}` : "Send message"}
              className="size-11 shrink-0 rounded-full p-0"
            >
              {pending ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="size-5" aria-hidden="true" />
              )}
            </Button>
          </div>

          {input.length > 3600 ? (
            <p
              className={cn(
                "mt-1.5 text-right text-[11px]",
                input.length >= 4000
                  ? "text-neutral-300"
                  : "text-neutral-400",
              )}
            >
              {input.length} / 4000
            </p>
          ) : null}
        </div>
      </form>

      <Modal
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) {
            setDeleteTarget(null);
          }
        }}
        title="Delete this message?"
        description={
          deleteTarget
            ? `${
                deleteTarget.role === "user"
                  ? "Your message"
                  : `${character.name}'s message`
              } will be removed. The next reply will use the history that remains.`
            : undefined
        }
      >
        {deleteTarget ? (
          <p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-sm leading-6 text-neutral-300">
            {deleteTarget.content}
          </p>
        ) : null}
        <div className="mt-5 flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setDeleteTarget(null)}
            disabled={deleting}
          >
            Keep it
          </Button>
          <Button
            type="button"
            onClick={confirmDelete}
            disabled={deleting}
            className="bg-red-600 text-white hover:bg-red-500"
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
