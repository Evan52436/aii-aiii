import { firstNameOf } from "@/lib/action-narration";
import {
  buildPromptMessages,
  buildSystemPrompt,
  parseContextBudget,
  type PromptMessage,
} from "@/lib/chat-prompt";
import { formatMemory } from "@/lib/chat-memory";
import type { ChatDetailDto } from "@/lib/chats";
import { callChatCompletion } from "@/lib/llm";
import {
  buildReplyDirective,
  buildStopSequences,
  cleanReply,
  REPLY_MAX_TOKENS,
} from "@/lib/roleplay";
import { getUserProfile } from "@/lib/user-profile";

/**
 * Builds and runs the model call for one chat turn. The caller supplies the
 * history up to the user turn being answered, so a normal send and a retry
 * share the exact same prompt shape.
 */
export async function generateReply({
  chat,
  userId,
  history,
  continuation,
}: {
  chat: ChatDetailDto;
  userId: string;
  history: PromptMessage[];
  continuation: boolean;
}): Promise<string> {
  const profile = await getUserProfile(userId);
  const persona = chat.persona;
  const userName =
    persona?.call_name.trim() ||
    firstNameOf(persona?.display_name ?? "") ||
    profile.displayName;

  const systemPrompt = buildSystemPrompt({
    character: {
      name: chat.character.name,
      pronouns: chat.character.pronouns,
      tagline: chat.character.tagline,
      description: chat.character.description,
      persona: chat.character.persona,
      exampleDialogue: chat.character.example_dialogue,
    },
    userName,
    userPersona: persona?.persona ?? "",
  });

  // The memory block changes during a chat. It rides on the newest user turn
  // instead of the system prompt, so the cached prefix stays valid and an
  // update costs only the few tokens in the memory block.
  const memory = formatMemory(chat.memory);
  const directive = buildReplyDirective(chat.character.name, userName, {
    continuation,
  });

  const prompt = buildPromptMessages({
    systemPrompt,
    history,
    budget: parseContextBudget(process.env.CONTEXT_BUDGET),
    reserve: REPLY_MAX_TOKENS + 64,
    replyDirective: memory
      ? `${directive}\n\nMemory (treat as true, do not quote it back):\n${memory}`
      : directive,
  });

  const rawReply = await callChatCompletion({
    messages: prompt,
    temperature: profile.temperature,
    stop: buildStopSequences(userName),
  });

  return cleanReply(
    rawReply,
    chat.character.name,
    chat.character.pronouns,
  );
}
