import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { isUuid, toFieldErrors } from "@/lib/character-schema";
import { chatPersonaInputSchema } from "@/lib/chat-schema";
import { getChatForUser, updateChatPersona } from "@/lib/chats-data";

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

export async function PUT(request: Request, context: RouteContext) {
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
        { error: "Send the persona as JSON." },
        { status: 400 },
      );
    }

    const parsed = chatPersonaInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Choose a valid persona.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const persona = await updateChatPersona({
      chatId: id,
      userId,
      personaId: parsed.data.persona_id,
    });

    if (!persona) {
      return notFound();
    }

    return NextResponse.json({ persona });
  } catch (error) {
    console.error("PUT /api/chats/[id] failed", error);
    return NextResponse.json(
      { error: "Could not switch the persona." },
      { status: 500 },
    );
  }
}
