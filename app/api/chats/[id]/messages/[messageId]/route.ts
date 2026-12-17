import { after, NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { generateReply } from "@/lib/chat-reply";
import { isUuid } from "@/lib/character-schema";
import {
  deleteMessageForUser,
  getChatForUser,
  updateAssistantMessageForUser,
} from "@/lib/chats-data";
import { LlmError } from "@/lib/llm";
import { refreshSceneForChat } from "@/lib/scene-summary";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RouteContext = {
  params: Promise<{ id: string; messageId: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Message not found." }, { status: 404 });
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id, messageId } = await context.params;

    if (!isUuid(id) || !isUuid(messageId)) {
      return notFound();
    }

    const deleted = await deleteMessageForUser({
      chatId: id,
      messageId,
      userId,
    });

    if (!deleted) {
      return notFound();
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/chats/[id]/messages/[messageId] failed", error);
    return NextResponse.json(
      { error: "Could not delete the message." },
      { status: 500 },
    );
  }
}

/**
 * Rewrites the newest assistant reply using the same history the original
 * reply saw. The old text is replaced rather than appended, so retrying does
 * not grow the transcript or leave two competing answers.
 */
export async function POST(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id, messageId } = await context.params;

    if (!isUuid(id) || !isUuid(messageId)) {
      return notFound();
    }

    const chat = await getChatForUser(id, userId);
    if (!chat) {
      return notFound();
    }

    const index = chat.messages.findIndex(
      (message) => message.id === messageId,
    );
    const target = chat.messages[index];

    if (
      index < 0 ||
      !target ||
      target.role !== "assistant" ||
      index !== chat.messages.length - 1
    ) {
      return NextResponse.json(
        { error: "Only the most recent reply can be tried again." },
        { status: 409 },
      );
    }

    const history = chat.messages.slice(0, index).map((message) => ({
      role: message.role,
      content: message.content,
    }));
    const previous = chat.messages[index - 1];
    const continuation =
      previous?.role === "user" && previous.content.trim().length === 0;

    const reply = await generateReply({
      chat,
      userId,
      history,
      continuation,
    });
    if (!reply) {
      return NextResponse.json(
        { error: "The model returned an empty reply. Try again." },
        { status: 502 },
      );
    }

    const updated = await updateAssistantMessageForUser({
      chatId: id,
      messageId,
      userId,
      content: reply,
    });

    if (!updated) {
      return notFound();
    }

    // The retry rewrote the newest reply, so the scene note should follow it.
    after(() => refreshSceneForChat({ chat, userId }));

    return NextResponse.json({ reply: updated });
  } catch (error) {
    if (error instanceof LlmError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("POST /api/chats/[id]/messages/[messageId] failed", error);
    return NextResponse.json(
      { error: "Could not try that reply again." },
      { status: 500 },
    );
  }
}
