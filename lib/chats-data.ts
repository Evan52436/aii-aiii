import "server-only";

import { and, asc, desc, eq, inArray } from "drizzle-orm";

import type { CharacterDto } from "@/lib/characters";
import { characterPronounsSchema } from "@/lib/character-schema";
import { firstNameOf } from "@/lib/action-narration";
import type {
  ChatDetailDto,
  ChatMessageDto,
  ChatSummaryDto,
} from "@/lib/chats";
import { db } from "@/lib/db";
import { characters, chats, messages, personas } from "@/lib/db/schema";
import { getDefaultPersona } from "@/lib/personas-data";
import type { PersonaSummary } from "@/lib/personas";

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
  const persona = await getDefaultPersona(userId);
  const userName =
    persona?.call_name.trim() ||
    firstNameOf(persona?.display_name ?? "") ||
    "User";
  const greeting = character.greeting
    .trim()
    .replace(/\{\{user\}\}/gi, () => userName)
    .replace(/\{\{char\}\}/gi, () => firstNameOf(character.name));

  return db.transaction(async (tx) => {
    const [chat] = await tx
      .insert(chats)
      .values({
        userId,
        characterId: character.id,
        personaId: persona?.id ?? null,
        title: character.name,
      })
      .returning();

    if (greeting) {
      await tx.insert(messages).values({
        userId,
        chatId: chat.id,
        role: "assistant",
        content: greeting,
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
      characterPronouns: characters.pronouns,
      characterTagline: characters.tagline,
      characterDescription: characters.description,
      characterPersona: characters.persona,
      characterExampleDialogue: characters.exampleDialogue,
      characterAvatarUrl: characters.avatarUrl,
      personaId: personas.id,
      personaName: personas.name,
      personaDisplayName: personas.displayName,
      personaCallName: personas.callName,
      personaText: personas.persona,
    })
    .from(chats)
    .innerJoin(characters, eq(chats.characterId, characters.id))
    .leftJoin(personas, eq(chats.personaId, personas.id))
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

  const persona: PersonaSummary | null =
    row.personaId && row.personaDisplayName !== null
      ? {
          id: row.personaId,
          name: row.personaName ?? "",
          display_name: row.personaDisplayName,
          call_name: row.personaCallName ?? "",
          persona: row.personaText ?? "",
        }
      : await getDefaultPersona(userId);

  return {
    id: row.id,
    title: row.title || row.characterName,
    character: {
      id: row.characterId,
      name: row.characterName,
      pronouns: characterPronounsSchema.parse(row.characterPronouns),
      tagline: row.characterTagline,
      description: row.characterDescription,
      persona: row.characterPersona,
      example_dialogue: row.characterExampleDialogue,
      avatar_url: row.characterAvatarUrl,
    },
    persona,
    last_message: chatMessages.at(-1)?.content ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    messages: chatMessages.map(toMessageDto),
  };
}

export async function updateChatPersona({
  chatId,
  userId,
  personaId,
}: {
  chatId: string;
  userId: string;
  personaId: string;
}): Promise<PersonaSummary | null> {
  const [persona] = await db
    .select()
    .from(personas)
    .where(and(eq(personas.id, personaId), eq(personas.userId, userId)))
    .limit(1);

  if (!persona) {
    return null;
  }

  const [updated] = await db
    .update(chats)
    .set({ personaId: persona.id })
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .returning({ id: chats.id });

  if (!updated) {
    return null;
  }

  return {
    id: persona.id,
    name: persona.name,
    display_name: persona.displayName,
    call_name: persona.callName,
    persona: persona.persona,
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
