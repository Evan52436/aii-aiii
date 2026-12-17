import "server-only";

import { and, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { chats, messages } from "@/lib/db/schema";
import { parseMemory, setScene } from "@/lib/chat-memory";
import type { ChatDetailDto } from "@/lib/chats";
import { callChatCompletion } from "@/lib/llm";
import {
  buildSceneSummaryPrompt,
  cleanSceneSummary,
  type SceneTurn,
} from "@/lib/scene-summary-prompt";

const MAX_INPUT_MESSAGES = 6;

export async function summarizeScene({
  characterName,
  userName,
  previous,
  messages: turns,
}: {
  characterName: string;
  userName: string;
  previous: string;
  messages: SceneTurn[];
}): Promise<string> {
  const { system, user } = buildSceneSummaryPrompt({
    characterName,
    userName,
    previous,
    messages: turns,
  });

  const raw = await callChatCompletion({
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    temperature: 0.2,
    stop: [],
    maxTokens: 140,
  });

  return cleanSceneSummary(raw);
}

const inFlight = new Set<string>();

/** Derives the names the summary prompt uses from the chat itself. */
export function refreshSceneForChat({
  chat,
  userId,
}: {
  chat: ChatDetailDto;
  userId: string;
}): Promise<void> {
  const persona = chat.persona;
  return refreshSceneMemory({
    chatId: chat.id,
    userId,
    characterName: chat.character.name,
    userName:
      persona?.call_name.trim() ||
      persona?.display_name.trim().split(/\s+/)[0] ||
      "the player",
  });
}

/**
 * Rewrites the stored scene state from the newest turns. Runs after the reply
 * has been sent, so the extra model call never delays the user.
 */
export async function refreshSceneMemory({
  chatId,
  userId,
  characterName,
  userName,
}: {
  chatId: string;
  userId: string;
  characterName: string;
  userName: string;
}): Promise<void> {
  if (inFlight.has(chatId)) {
    return;
  }
  inFlight.add(chatId);

  try {
    const [chat] = await db
      .select({ memory: chats.memory })
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
      .limit(1);
    if (!chat) {
      return;
    }

    const rows = await db
      .select({ role: messages.role, content: messages.content })
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(desc(messages.createdAt), desc(messages.role))
      .limit(MAX_INPUT_MESSAGES);

    const turns = rows
      .reverse()
      .filter(
        (row): row is SceneTurn =>
          (row.role === "user" || row.role === "assistant") &&
          row.content.trim().length > 0,
      );

    if (turns.length === 0) {
      return;
    }

    const memory = parseMemory(chat.memory);
    const scene = await summarizeScene({
      characterName,
      userName,
      previous: memory.scene,
      messages: turns,
    });
    if (!scene) {
      return;
    }

    await db
      .update(chats)
      .set({ memory: setScene(memory, scene) })
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)));
  } catch (error) {
    // A failed summary must never touch the chat itself.
    console.error("refreshSceneMemory failed", error);
  } finally {
    inFlight.delete(chatId);
  }
}
