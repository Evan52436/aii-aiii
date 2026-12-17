import { after, NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { generateReply } from "@/lib/chat-reply";
import { chatMessageInputSchema } from "@/lib/chat-schema";
import { toFieldErrors, isUuid } from "@/lib/character-schema";
import { getChatForUser, saveExchange } from "@/lib/chats-data";
import { LlmError } from "@/lib/llm";
import { replyLoops, sceneEndingRequested } from "@/lib/roleplay";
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

    const recentAssistant = chat.messages
      .filter((message) => message.role === "assistant")
      .map((message) => message.content)
      .slice(-4);

    const generate = (onDelta?: (delta: string) => void, forceChange = false) =>
      generateReply({
        chat,
        userId,
        history,
        continuation: isContinuation,
        onDelta,
        forceChange,
      });

    const save = async (reply: string) => {
      if (!reply) {
        throw new LlmError(
          "The model returned an empty reply. Try again.",
          502,
        );
      }
      return saveExchange({
        chatId: id,
        userId,
        userContent: content,
        replyContent: reply,
      });
    };

    // Keep the scene note current without making the user wait. The summary
    // runs on the second model slot, so it no longer blocks a reply, but it
    // still forces the next prompt to re-read what changed. Every fourth
    // exchange keeps a scene current without that cost, and an ending is
    // refreshed at once so the next reply cannot restart the act.
    const userTurns =
      chat.messages.filter((message) => message.role === "user").length + 1;
    if (userTurns % 4 === 0 || sceneEndingRequested(content)) {
      after(() => refreshSceneForChat({ chat, userId }));
    }

    const wantsStream =
      new URL(request.url).searchParams.get("stream") === "1";

    if (!wantsStream) {
      const reply = await generate();
      const exchange = await save(reply);

      return NextResponse.json(
        {
          user_message: exchange.userMessage,
          reply: exchange.reply,
        },
        { status: 201 },
      );
    }

    // Streaming path. The first token reaches the phone while the rest is
    // still generation, which is most of the felt latency on a CPU model. The
    // repeat retry cannot be silent here, so a looping reply is replaced once
    // the better one arrives.
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: unknown) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
          );
        };

        try {
          let reply = await generate((delta) => send({ delta }));

          if (!isContinuation && replyLoops(reply, recentAssistant)) {
            const retry = await generate(undefined, true);
            if (retry && !replyLoops(retry, recentAssistant)) {
              reply = retry;
              send({ replace: retry });
            }
          }

          const exchange = await save(reply);
          send({
            done: true,
            user_message: exchange.userMessage,
            reply: exchange.reply,
          });
        } catch (error) {
          send({
            error:
              error instanceof LlmError
                ? error.message
                : "Could not send the message.",
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 201,
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-cache, no-transform",
        connection: "keep-alive",
      },
    });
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
