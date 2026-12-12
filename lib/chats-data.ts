import "server-only";

import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";

import type { CharacterDto } from "@/lib/characters";
import { characterPronounsSchema } from "@/lib/character-schema";
import { firstNameOf } from "@/lib/action-narration";
import {
  addRecentBeat,
  extractMemory,
  forgetFact,
  forgetPin,
  forgetRecentBeat,
  parseMemory,
  replaceRecentBeat,
  summarizeBeat,
  togglePinned,
  type ChatMemory,
} from "@/lib/chat-memory";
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
      memory: chats.memory,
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
    .orderBy(asc(messages.createdAt), desc(messages.role), asc(messages.id));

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
    memory: parseMemory(row.memory),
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

  const [chat] = await db
    .select({ personaId: chats.personaId })
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .limit(1);

  if (!chat) {
    return null;
  }

  let previousName = "";

  if (chat.personaId) {
    const [previous] = await db
      .select({
        displayName: personas.displayName,
        callName: personas.callName,
      })
      .from(personas)
      .where(eq(personas.id, chat.personaId))
      .limit(1);

    previousName =
      previous?.callName.trim() || firstNameOf(previous?.displayName ?? "");
  } else {
    const previous = await getDefaultPersona(userId);
    previousName =
      previous?.call_name.trim() ||
      firstNameOf(previous?.display_name ?? "");
  }

  const [updated] = await db
    .update(chats)
    .set({ personaId: persona.id })
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .returning({ id: chats.id });

  if (!updated) {
    return null;
  }

  const nextName = persona.callName.trim() || firstNameOf(persona.displayName);

  if (previousName && nextName && previousName !== nextName) {
    await renameOpeningGreeting({
      chatId,
      userId,
      from: previousName,
      to: nextName,
    });
  }

  return {
    id: persona.id,
    name: persona.name,
    display_name: persona.displayName,
    call_name: persona.callName,
    persona: persona.persona,
  };
}

/**
 * Before the first user message, the only line in the chat is the greeting.
 * Switching persona then should re-address that greeting, otherwise the old
 * call name stays in the opening line and the character keeps copying it.
 */
async function renameOpeningGreeting({
  chatId,
  userId,
  from,
  to,
}: {
  chatId: string;
  userId: string;
  from: string;
  to: string;
}) {
  const [userMessage] = await db
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.chatId, chatId),
        eq(messages.userId, userId),
        eq(messages.role, "user"),
        ne(messages.content, ""),
      ),
    )
    .limit(1);

  if (userMessage) {
    return;
  }

  const [opening] = await db
    .select({ id: messages.id, content: messages.content })
    .from(messages)
    .where(
      and(
        eq(messages.chatId, chatId),
        eq(messages.userId, userId),
        eq(messages.role, "assistant"),
      ),
    )
    .orderBy(asc(messages.createdAt), asc(messages.id))
    .limit(1);

  if (!opening) {
    return;
  }

  const name = new RegExp(
    `\\b${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
    "g",
  );
  const content = opening.content.replace(name, () => to);

  if (content !== opening.content) {
    await db
      .update(messages)
      .set({ content })
      .where(eq(messages.id, opening.id));
  }
}

export async function deleteMessageForUser({
  chatId,
  messageId,
  userId,
}: {
  chatId: string;
  messageId: string;
  userId: string;
}): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(messages)
      .where(
        and(
          eq(messages.id, messageId),
          eq(messages.chatId, chatId),
          eq(messages.userId, userId),
        ),
      )
      .returning({ id: messages.id, content: messages.content });

    if (!deleted) {
      return false;
    }

    // A deleted message should not keep coming back through memory, either as
    // a pinned detail or as a recent beat.
    const [chatRow] = await tx
      .select({ memory: chats.memory })
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
      .limit(1);

    const memory = forgetRecentBeat(
      forgetPin(parseMemory(chatRow?.memory), messageId),
      deleted.content,
    );

    await tx
      .update(chats)
      .set({ memory })
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)));

    return true;
  });
}

/** Replaces a stored assistant reply so a retry rewrites the same turn. */
export async function updateAssistantMessageForUser({
  chatId,
  messageId,
  userId,
  content,
}: {
  chatId: string;
  messageId: string;
  userId: string;
  content: string;
}): Promise<ChatMessageDto | null> {
  return db.transaction(async (tx) => {
    const [chatRow] = await tx
      .select({ memory: chats.memory })
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
      .limit(1);

    const [updated] = await tx
      .update(messages)
      .set({ content })
      .where(
        and(
          eq(messages.id, messageId),
          eq(messages.chatId, chatId),
          eq(messages.userId, userId),
          eq(messages.role, "assistant"),
        ),
      )
      .returning();

    if (!updated) {
      return null;
    }

    await tx
      .update(chats)
      .set({
        updatedAt: new Date(),
        memory: replaceRecentBeat(
          parseMemory(chatRow?.memory),
          summarizeBeat(content),
        ),
      })
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)));

    return toMessageDto(updated);
  });
}

/** Loads a chat's compact memory without pulling the whole transcript. */
export async function getChatMemory({
  chatId,
  userId,
}: {
  chatId: string;
  userId: string;
}): Promise<ChatMemory | null> {
  const [row] = await db
    .select({ memory: chats.memory })
    .from(chats)
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .limit(1);

  return row ? parseMemory(row.memory) : null;
}

async function writeChatMemory({
  chatId,
  userId,
  memory,
}: {
  chatId: string;
  userId: string;
  memory: ChatMemory;
}): Promise<ChatMemory | null> {
  const [updated] = await db
    .update(chats)
    .set({ memory })
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .returning({ id: chats.id });

  return updated ? memory : null;
}

/**
 * Pins or unpins one message. Pinning copies the text into memory so the
 * detail survives after the message scrolls out of the prompt budget.
 */
export async function togglePinForUser({
  chatId,
  userId,
  messageId,
}: {
  chatId: string;
  userId: string;
  messageId: string;
}): Promise<{ memory: ChatMemory; pinned: boolean } | null> {
  const [row] = await db
    .select({ memory: chats.memory, content: messages.content })
    .from(chats)
    .innerJoin(
      messages,
      and(
        eq(messages.chatId, chats.id),
        eq(messages.id, messageId),
        eq(messages.userId, userId),
      ),
    )
    .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
    .limit(1);

  if (!row) {
    return null;
  }

  const result = togglePinned(parseMemory(row.memory), {
    id: messageId,
    content: row.content,
  });

  const memory = await writeChatMemory({
    chatId,
    userId,
    memory: result.memory,
  });

  return memory ? { memory, pinned: result.pinned } : null;
}

export async function forgetFactForUser({
  chatId,
  userId,
  fact,
}: {
  chatId: string;
  userId: string;
  fact: string;
}): Promise<ChatMemory | null> {
  const memory = await getChatMemory({ chatId, userId });
  if (!memory) {
    return null;
  }

  return writeChatMemory({
    chatId,
    userId,
    memory: forgetFact(memory, fact),
  });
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
    const [chatRow] = await tx
      .select({ memory: chats.memory })
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
      .limit(1);

    // Both rows land in one transaction, so the database default would give
    // them the same timestamp. Order them explicitly, otherwise a UUID tiebreak
    // can put the reply above the user line it answered.
    const sentAt = Date.now();

    const [userMessage] = await tx
      .insert(messages)
      .values({
        userId,
        chatId,
        role: "user",
        content: userContent,
        createdAt: new Date(sentAt),
      })
      .returning();

    const [reply] = await tx
      .insert(messages)
      .values({
        userId,
        chatId,
        role: "assistant",
        content: replyContent,
        createdAt: new Date(sentAt + 1),
      })
      .returning();

    await tx
      .update(chats)
      .set({
        updatedAt: new Date(),
        memory: addRecentBeat(
          extractMemory(parseMemory(chatRow?.memory), userContent),
          summarizeBeat(replyContent),
        ),
      })
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)));

    return {
      userMessage: toMessageDto(userMessage),
      reply: toMessageDto(reply),
    };
  });
}
