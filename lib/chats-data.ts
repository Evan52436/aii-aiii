import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";

import type { CharacterDto } from "@/lib/characters";
import type {
  ChatDetailDto,
  ChatMessageDto,
  ChatSummaryDto,
} from "@/lib/chats";
import { db } from "@/lib/db";
import { characters, chats, messages } from "@/lib/db/schema";

function toMessageDto(
  row: typeof messages.$inferSelect,
): ChatMessageDto {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    created_at: row.createdAt.toISOString(),
  };
}

export async function createChatForCharacter(
  userId: string,
  character: Pick<CharacterDto, "id" | "name" | "greeting">,
) {
  return db.transaction(async (tx) => {
    const [chat] = await tx
      .insert(chats)
      .values({
        userId,
        characterId: character.id,
        title: character.name,
      })
      .returning();

    if (character.greeting.trim()) {
      await tx.insert(messages).values({
        userId,
        chatId: chat.id,
        role: "assistant",
        content: character.greeting.trim(),
      });
    }

    return chat;
  });
}

export async function listChatsForUser(
  userId: string,
): Promise<ChatSummaryDto[]> {
  const rows = await db
    .select({
      id: chats.id,
      title: chats.title,
      createdAt: chats.createdAt,
      updatedAt: chats.updatedAt,
      characterId: characters.id,
      characterName: characters.name,
      characterTagline: characters.tagline,
      characterAvatarUrl: characters.avatarUrl,
    })
    .from(chats)
    .innerJoin(characters, eq(chats.characterId, characters.id))
    .where(eq(chats.userId, userId))
    .orderBy(desc(chats.updatedAt));

  if (rows.length === 0) {
    return [];
  }

  const recentMessages = await db
    .select({
      chatId: messages.chatId,
      content: messages.content,
    })
    .from(messages)
    .where(
      and(
        eq(messages.userId, userId),
        inArray(
          messages.chatId,
          rows.map((row) => row.id),
        ),
      ),
    )
    .orderBy(desc(messages.createdAt));

  const lastMessageByChat = new Map<string, string>();
  for (const message of recentMessages) {
    if (!lastMessageByChat.has(message.chatId)) {
      lastMessageByChat.set(message.chatId, message.content);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    title: row.title || row.characterName,
    character: {
      id: row.characterId,
      name: row.characterName,
      tagline: row.characterTagline,
      avatar_url: row.characterAvatarUrl,
    },
    last_message: lastMessageByChat.get(row.id) ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  }));
}

export async function getChatForUser(
  id: string,
  userId: string,
): Promise<ChatDetailDto | null> {
  const [row] = await db
    .select({
      id: chats.id,
      title: chats.title,
      createdAt: chats.createdAt,
      updatedAt: chats.updatedAt,
      characterId: characters.id,
      characterName: characters.name,
      characterTagline: characters.tagline,
      characterDescription: characters.description,
      characterPersona: characters.persona,
      characterExampleDialogue: characters.exampleDialogue,
      characterAvatarUrl: characters.avatarUrl,
    })
    .from(chats)
    .innerJoin(characters, eq(chats.characterId, characters.id))
    .where(and(eq(chats.id, id), eq(chats.userId, userId)))
    .limit(1);

  if (!row) {
    return null;
  }

  const chatMessages = await db
    .select()
    .from(messages)
    .where(and(eq(messages.chatId, id), eq(messages.userId, userId)))
    .orderBy(asc(messages.createdAt), asc(messages.id));

  return {
    id: row.id,
    title: row.title || row.characterName,
    character: {
      id: row.characterId,
      name: row.characterName,
      tagline: row.characterTagline,
      description: row.characterDescription,
      persona: row.characterPersona,
      example_dialogue: row.characterExampleDialogue,
      avatar_url: row.characterAvatarUrl,
    },
    last_message: chatMessages.at(-1)?.content ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    messages: chatMessages.map(toMessageDto),
  };
}

export async function saveExchange({
  chatId,
  userId,
  userContent,
  replyContent,
}: {
  chatId: string;
  userId: string;
  userContent: string;
  replyContent: string;
}): Promise<{ userMessage: ChatMessageDto; reply: ChatMessageDto }> {
  return db.transaction(async (tx) => {
    const [userMessage] = await tx
      .insert(messages)
      .values({
        userId,
        chatId,
        role: "user",
        content: userContent,
      })
      .returning();

    const [reply] = await tx
      .insert(messages)
      .values({
        userId,
        chatId,
        role: "assistant",
        content: replyContent,
      })
      .returning();

    await tx
      .update(chats)
      .set({ updatedAt: new Date() })
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)));

    return {
      userMessage: toMessageDto(userMessage),
      reply: toMessageDto(reply),
    };
  });
}
