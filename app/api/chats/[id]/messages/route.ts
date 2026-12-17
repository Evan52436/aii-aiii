import { after, NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { generateReply } from "@/lib/chat-reply";
import { chatMessageInputSchema } from "@/lib/chat-schema";
import { toFieldErrors, isUuid } from "@/lib/character-schema";
import { getChatForUser, saveExchange } from "@/lib/chats-data";
import { LlmError } from "@/lib/llm";
import { sceneEndingRequested } from "@/lib/roleplay";
import { refreshSceneForChat } from "@/lib/scene-summary";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Chat not found." }, { status: 404 });
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send the message as JSON." },
        { status: 400 },
      );
    }

    const parsed = chatMessageInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Write a message first.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const chat = await getChatForUser(id, userId);
    if (!chat) {
      return notFound();
    }

    // A blank message is a deliberate nudge: the user wants the character to
    // keep going on their own. Store it empty and steer the reply with a
    // continuation directive instead of an answer.
    const content = parsed.data.content.trim();
    const isContinuation = content.length === 0;

    const history = [
      ...chat.messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      { role: "user" as const, content },
    ];

    const reply = await generateReply({
      chat,
      userId,
      history,
      continuation: isContinuation,
    });
    if (!reply) {
      return NextResponse.json(
        { error: "The model returned an empty reply. Try again." },
        { status: 502 },
      );
    }

    const exchange = await saveExchange({
      chatId: id,
      userId,
      userContent: content,
      replyContent: reply,
    });

    // Keep the scene note current without making the user wait. Every second
    // exchange is enough to follow a scene, and an ending is refreshed at once
    // so the next reply cannot restart the act. The note rides in the memory
    // block with the following reply.
    const userTurns =
      chat.messages.filter((message) => message.role === "user").length + 1;
    if (
      userTurns === 1 ||
      userTurns % 2 === 0 ||
      sceneEndingRequested(content)
    ) {
      after(() => refreshSceneForChat({ chat, userId }));
    }

    return NextResponse.json(
      {
        user_message: exchange.userMessage,
        reply: exchange.reply,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof LlmError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("POST /api/chats/[id]/messages failed", error);
    return NextResponse.json(
      { error: "Could not send the message." },
      { status: 500 },
    );
  }
}
