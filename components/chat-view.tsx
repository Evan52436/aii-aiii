"use client";

import {
  Bookmark,
  BookmarkCheck,
  Brain,
  ChevronLeft,
  Loader2,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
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
import type { ChatMemory } from "@/lib/chat-memory";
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
  initialMemory,
  personas,
}: {
  chatId: string;
  character: ChatCharacterFullDto;
  initialMessages: ChatMessageDto[];
  initialPersona: PersonaSummary | null;
  initialMemory: ChatMemory;
  personas: PersonaSummary[];
}) {
  const toast = useToast();
  const [messages, setMessages] = useState(initialMessages);
  const [persona, setPersona] = useState(initialPersona);
  const [memory, setMemory] = useState(initialMemory);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChatMessageDto | null>(null);
  const [actionTarget, setActionTarget] = useState<ChatMessageDto | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pinning, setPinning] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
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
  }, [messages.length, pending, messages.at(-1)?.content.length]);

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
    if (pending || deleting || retryingId || message.id.startsWith("pending-")) {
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
      setActionTarget(message);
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
    if (pending || deleting || retryingId || message.id.startsWith("pending-")) {
      return;
    }
    event.preventDefault();
    cancelLongPress();
    setActionTarget(message);
  }

  const pinnedIds = new Set(memory.pinned.map((item) => item.id));

  async function togglePin(message: ChatMessageDto) {
    if (pinning) {
      return;
    }
    if (!message.content.trim()) {
      toast.error("There is nothing to remember in a blank message.");
      return;
    }

    setPinning(true);
    try {
      const response = await fetch(`/api/chats/${chatId}/memory`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messageId: message.id }),
      });
      const data = (await response.json().catch(() => null)) as
        | { memory?: ChatMemory; pinned?: boolean; error?: string }
        | null;

      if (!response.ok || !data?.memory) {
        throw new Error(data?.error ?? "Could not update memory.");
      }

      setMemory(data.memory);
      toast.success(
        data.pinned ? "Remembered for this chat." : "Removed from memory.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update memory.",
      );
    } finally {
      setPinning(false);
    }
  }

  async function forgetFact(fact: string) {
    try {
      const response = await fetch(`/api/chats/${chatId}/memory`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ fact }),
      });
      const data = (await response.json().catch(() => null)) as
        | { memory?: ChatMemory; error?: string }
        | null;

      if (!response.ok || !data?.memory) {
        throw new Error(data?.error ?? "Could not update memory.");
      }

      setMemory(data.memory);
      toast.success("Forgotten.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update memory.",
      );
    }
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
      setMemory((current) => ({
        ...current,
        pinned: current.pinned.filter((item) => item.id !== target.id),
      }));
      setDeleteTarget(null);
      setActionTarget(null);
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

  async function retryReply(message: ChatMessageDto) {
    if (pending || retryingId) {
      return;
    }

    setRetryingId(message.id);

    try {
      const response = await fetch(
        `/api/chats/${chatId}/messages/${message.id}`,
        { method: "POST" },
      );
      const data = (await response.json().catch(() => null)) as
        | { reply?: ChatMessageDto; error?: string }
        | null;

      if (!response.ok || !data?.reply) {
        throw new Error(data?.error ?? "Could not try that reply again.");
      }

      const replacement = data.reply;
      setMessages((current) =>
        current.map((item) => (item.id === message.id ? replacement : item)),
      );
      toast.success("Reply rewritten.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not try that reply again.",
      );
    } finally {
      setRetryingId(null);
    }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || retryingId) {
      return;
    }

    // An empty send is intentional: it tells the character to keep going.
    const content = input.trim();

    const optimistic: ChatMessageDto = {
      id: `pending-${Date.now()}`,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };

    setPending(true);
    setInput("");
    setMessages((current) => [...current, optimistic]);

    const streamId = `stream-${Date.now()}`;
    let streamingAdded = false;

    try {
      const response = await fetch(`/api/chats/${chatId}/messages?stream=1`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Could not send the message.");
      }

      setStreamingId(streamId);
      streamingAdded = true;
      setMessages((current) => [
        ...current,
        {
          id: streamId,
          role: "assistant",
          content: "",
          created_at: new Date().toISOString(),
        },
      ]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let text = "";
      let final: { user_message: ChatMessageDto; reply: ChatMessageDto } | null =
        null;
      let streamError: string | null = null;

      const update = (next: string) => {
        text = next;
        setMessages((current) =>
          current.map((message) =>
            message.id === streamId ? { ...message, content: text } : message,
          ),
        );
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        buffer += decoder.decode(value, { stream: true });

        let boundary = buffer.indexOf("\n\n");
        while (boundary >= 0) {
          const raw = buffer.slice(0, boundary).trim();
          buffer = buffer.slice(boundary + 2);
          boundary = buffer.indexOf("\n\n");

          if (!raw.startsWith("data:")) {
            continue;
          }
          let payload: {
            delta?: string;
            replace?: string;
            error?: string;
            done?: boolean;
            user_message?: ChatMessageDto;
            reply?: ChatMessageDto;
          };
          try {
            payload = JSON.parse(raw.slice(5).trim());
          } catch {
            continue;
          }

          if (typeof payload.delta === "string") {
            update(text + payload.delta);
          } else if (typeof payload.replace === "string") {
            update(payload.replace);
          } else if (payload.error) {
            streamError = payload.error;
          } else if (payload.done && payload.user_message && payload.reply) {
            final = {
              user_message: payload.user_message,
              reply: payload.reply,
            };
          }
        }
      }

      if (streamError || !final) {
        throw new Error(streamError ?? "The model did not finish the reply.");
      }

      setMessages((current) => [
        ...current.filter(
          (message) =>
            message.id !== optimistic.id && message.id !== streamId,
        ),
        final!.user_message,
        final!.reply,
      ]);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } catch (error) {
      setMessages((current) =>
        current.filter(
          (message) =>
            message.id !== optimistic.id &&
            !(streamingAdded && message.id === streamId),
        ),
      );
      setInput(content);
      toast.error(
        error instanceof Error ? error.message : "Could not send the message.",
      );
    } finally {
      setPending(false);
      setStreamingId(null);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  const lastMessage = messages.at(-1);
  const lastAssistantId =
    lastMessage?.role === "assistant" ? lastMessage.id : null;

  return (
    <div
      className="fixed inset-x-0 flex flex-col overscroll-none bg-neutral-950 md:left-[76px]"
      style={{
        top: "var(--chat-top, 0px)",
        height: "var(--chat-height, 100dvh)",
      }}
    >
      <header className="grid h-16 shrink-0 grid-cols-[44px_minmax(0,1fr)_auto_auto] items-center gap-1 border-b border-neutral-800 px-2 md:h-[72px] md:gap-2 md:px-4">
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

        <button
          type="button"
          onClick={() => setMemoryOpen(true)}
          aria-label="What this chat remembers"
          className="relative grid size-11 place-items-center rounded-full text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
        >
          <Brain className="size-5" aria-hidden="true" />
          {memory.pinned.length + memory.facts.length > 0 ? (
            <span
              aria-hidden="true"
              className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-neutral-300"
            />
          ) : null}
        </button>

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
                    {message.content.trim() ? (
                      <RichText text={message.content} />
                    ) : streamingId === message.id ? (
                      <span
                        className="inline-block text-neutral-400 motion-safe:animate-pulse"
                        aria-label={`${character.name} is writing`}
                      >
                        ▍
                      </span>
                    ) : (
                      <span className="text-sm italic text-neutral-400">
                        Continue
                      </span>
                    )}
                  </div>

                  <div
                    className={cn(
                      "absolute z-10 hidden flex-col gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 md:flex",
                      isUser ? "-left-12 top-0" : "-right-12 top-6",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => togglePin(message)}
                      disabled={pending || pinning || !message.content.trim()}
                      aria-pressed={pinnedIds.has(message.id)}
                      aria-label={
                        pinnedIds.has(message.id)
                          ? "Remove from memory"
                          : "Remember this message"
                      }
                      className={cn(
                        "grid size-11 place-items-center rounded-full border border-neutral-800 bg-bg text-neutral-500 transition-colors hover:text-neutral-100",
                        pinnedIds.has(message.id) && "text-neutral-100",
                      )}
                    >
                      {pinnedIds.has(message.id) ? (
                        <BookmarkCheck className="size-4" aria-hidden="true" />
                      ) : (
                        <Bookmark className="size-4" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(message)}
                      disabled={pending || deleting}
                      aria-label={
                        isUser
                          ? "Delete your message"
                          : `Delete ${character.name}'s message`
                      }
                      className="grid size-11 place-items-center rounded-full border border-neutral-800 bg-bg text-neutral-500 transition-colors hover:text-neutral-100"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>

                  {pinnedIds.has(message.id) ? (
                    <p
                      className={cn(
                        "mt-1 flex items-center gap-1 text-[11px] text-neutral-400",
                        isUser ? "justify-end" : "justify-start",
                      )}
                    >
                      <BookmarkCheck className="size-3" aria-hidden="true" />
                      Remembered
                    </p>
                  ) : null}

                  {message.id === lastAssistantId ? (
                    <div className="mt-2 flex justify-start">
                      <button
                        type="button"
                        onClick={() => retryReply(message)}
                        disabled={pending || retryingId !== null}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-xs text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100 disabled:pointer-events-none disabled:opacity-60"
                      >
                        <RefreshCw
                          className={cn(
                            "size-3.5",
                            retryingId === message.id && "animate-spin",
                          )}
                          aria-hidden="true"
                        />
                        {retryingId === message.id
                          ? "Rewriting…"
                          : "Try again"}
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}

          {pending && !streamingId ? (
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
              disabled={pending || retryingId !== null}
              aria-label={
                pending || retryingId
                  ? `Waiting for ${character.name}`
                  : input.trim()
                    ? "Send message"
                    : `Let ${character.name} continue`
              }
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
        open={actionTarget !== null}
        onClose={() => setActionTarget(null)}
        title="Message"
        description="Keep it in memory so it survives a long chat, or remove it from the history."
      >
        {actionTarget ? (
          <p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2.5 text-sm leading-6 text-neutral-300">
            {actionTarget.content}
          </p>
        ) : null}
        <div className="mt-5 flex flex-col gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              if (actionTarget) {
                void togglePin(actionTarget);
              }
            }}
            disabled={pinning || !actionTarget?.content.trim()}
          >
            <Bookmark className="size-4" aria-hidden="true" />
            {actionTarget && pinnedIds.has(actionTarget.id)
              ? "Remove from memory"
              : "Remember this"}
          </Button>
          {actionTarget?.id === lastAssistantId ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const target = actionTarget;
                setActionTarget(null);
                if (target) {
                  void retryReply(target);
                }
              }}
              disabled={retryingId !== null}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
          ) : null}
          <Button
            type="button"
            onClick={() => {
              if (actionTarget) {
                setDeleteTarget(actionTarget);
                setActionTarget(null);
              }
            }}
            className="bg-red-600 text-white hover:bg-red-500"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete message
          </Button>
          <Button
            type="button"
            variant="quiet"
            onClick={() => setActionTarget(null)}
          >
            Cancel
          </Button>
        </div>
      </Modal>

      <Modal
        open={memoryOpen}
        onClose={() => setMemoryOpen(false)}
        title="What this chat remembers"
        description="A recap of what you have already done rides along with every reply, so older turns survive when the history is trimmed."
      >
        <div className="space-y-4 text-sm leading-6 text-neutral-300">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Scene
            </p>
            <p className="mt-1">
              {memory.scene || "Nothing pinned here yet."}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Recent beats
            </p>
            {memory.recent.length === 0 ? (
              <p className="mt-1 text-neutral-400">
                A short recap of your actions appears as the scene moves.
              </p>
            ) : (
              <ul className="mt-1 space-y-1.5">
                {memory.recent.map((beat) => (
                  <li
                    key={beat}
                    className="break-words rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2"
                  >
                    {beat}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Remembered details
            </p>
            {memory.pinned.length === 0 ? (
              <p className="mt-1 text-neutral-400">
                Long press a message and choose Remember this.
              </p>
            ) : (
              <ul className="mt-1 space-y-2">
                {memory.pinned.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2"
                  >
                    <span className="min-w-0 break-words">{item.text}</span>
                    <button
                      type="button"
                      onClick={() => togglePin({ id: item.id, role: "user", content: item.text, created_at: "" })}
                      disabled={pinning}
                      className="shrink-0 rounded-lg px-2 py-1 text-xs text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
                    >
                      Forget
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Learned facts
            </p>
            {memory.facts.length === 0 ? (
              <p className="mt-1 text-neutral-400">
                Things you say about yourself show up here.
              </p>
            ) : (
              <ul className="mt-1 space-y-2">
                {memory.facts.map((fact) => (
                  <li
                    key={fact}
                    className="flex items-start justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2"
                  >
                    <span className="min-w-0 break-words">{fact}</span>
                    <button
                      type="button"
                      onClick={() => void forgetFact(fact)}
                      className="shrink-0 rounded-lg px-2 py-1 text-xs text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
                    >
                      Forget
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Modal>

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
