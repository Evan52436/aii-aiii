import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import {
  forgetFactForUser,
  getChatMemory,
  togglePinForUser,
} from "@/lib/chats-data";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Chat not found." }, { status: 404 });
}

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    const memory = await getChatMemory({ chatId: id, userId });
    if (!memory) {
      return notFound();
    }

    return NextResponse.json({ memory });
  } catch (error) {
    console.error("GET /api/chats/[id]/memory failed", error);
    return NextResponse.json(
      { error: "Could not load what this chat remembers." },
      { status: 500 },
    );
  }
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
      return badRequest("Send the message id as JSON.");
    }

    const messageId =
      typeof body === "object" && body !== null
        ? (body as { messageId?: unknown }).messageId
        : undefined;

    if (typeof messageId !== "string" || !isUuid(messageId)) {
      return badRequest("Send a valid message id.");
    }

    const result = await togglePinForUser({ chatId: id, userId, messageId });
    if (!result) {
      return notFound();
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/chats/[id]/memory failed", error);
    return NextResponse.json(
      { error: "Could not update what this chat remembers." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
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
      return badRequest("Send a message id or a fact as JSON.");
    }

    const record =
      typeof body === "object" && body !== null
        ? (body as { messageId?: unknown; fact?: unknown })
        : {};

    if (typeof record.messageId === "string" && isUuid(record.messageId)) {
      const result = await togglePinForUser({
        chatId: id,
        userId,
        messageId: record.messageId,
      });
      if (!result) {
        return notFound();
      }
      return NextResponse.json(result);
    }

    if (typeof record.fact === "string" && record.fact.trim()) {
      const memory = await forgetFactForUser({
        chatId: id,
        userId,
        fact: record.fact.trim(),
      });
      if (!memory) {
        return notFound();
      }
      return NextResponse.json({ memory });
    }

    return badRequest("Send a message id or a fact.");
  } catch (error) {
    console.error("DELETE /api/chats/[id]/memory failed", error);
    return NextResponse.json(
      { error: "Could not update what this chat remembers." },
      { status: 500 },
    );
  }
}
