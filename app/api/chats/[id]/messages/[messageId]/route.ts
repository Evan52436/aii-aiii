import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { deleteMessageForUser } from "@/lib/chats-data";

export const dynamic = "force-dynamic";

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
