import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { toFieldErrors } from "@/lib/character-schema";
import { getVisibleCharacter } from "@/lib/characters-data";
import { startChatInputSchema } from "@/lib/chat-schema";
import {
  createChatForCharacter,
  listChatsForUser,
} from "@/lib/chats-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getCurrentUserId();
    const chats = await listChatsForUser(userId);
    return NextResponse.json({ chats });
  } catch (error) {
    console.error("GET /api/chats failed", error);
    return NextResponse.json(
      { error: "Could not load chats." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getCurrentUserId();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send the chat as JSON." },
        { status: 400 },
      );
    }

    const parsed = startChatInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Choose a valid character.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const character = await getVisibleCharacter(
      parsed.data.character_id,
      userId,
    );
    if (!character) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 },
      );
    }

    const chat = await createChatForCharacter(userId, character);

    return NextResponse.json(
      {
        chat: {
          id: chat.id,
          character_id: character.id,
          title: chat.title,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/chats failed", error);
    return NextResponse.json(
      { error: "Could not start the chat." },
      { status: 500 },
    );
  }
}
