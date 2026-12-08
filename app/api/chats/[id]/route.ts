import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { getChatForUser } from "@/lib/chats-data";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Chat not found." }, { status: 404 });
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    const chat = await getChatForUser(id, userId);
    if (!chat) {
      return notFound();
    }

    return NextResponse.json({ chat });
  } catch (error) {
    console.error("GET /api/chats/[id] failed", error);
    return NextResponse.json(
      { error: "Could not load the chat." },
      { status: 500 },
    );
  }
}
