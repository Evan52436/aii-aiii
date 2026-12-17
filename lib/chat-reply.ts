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
  isRepeatedReply,
  isThinTurn,
  REPLY_MAX_TOKENS,
  repeatsRecentPhrase,
  sceneEndingRequested,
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
  const lastUserTurn =
    history.filter((message) => message.role === "user").at(-1)?.content ?? "";
  const newestUserIndex = history
    .map((message) => message.role)
    .lastIndexOf("user");
  const recentAssistantTurns = history
    .slice(0, Math.max(0, newestUserIndex))
    .filter((message) => message.role === "assistant")
    .map((message) => message.content)
    .slice(-4);
  const lastAssistantTurn = recentAssistantTurns.at(-1) ?? "";
  const directive = buildReplyDirective(chat.character.name, userName, {
    continuation,
    endScene: !continuation && sceneEndingRequested(lastUserTurn),
    thinInput: !continuation && isThinTurn(lastUserTurn),
  });

  const buildPrompt = (note: string) =>
    buildPromptMessages({
      systemPrompt,
      history,
      budget: parseContextBudget(process.env.CONTEXT_BUDGET),
      reserve: REPLY_MAX_TOKENS + 64,
      replyDirective: memory
        ? `${note}\n\nMemory (treat as true, do not quote it back):\n${memory}`
        : note,
    });

  const ask = async (note: string, temperature: number) =>
    cleanReply(
      await callChatCompletion({
        messages: buildPrompt(note),
        temperature,
        stop: buildStopSequences(userName),
      }),
      chat.character.name,
      chat.character.pronouns,
    );

  const loops = (text: string) =>
    isRepeatedReply(text, lastAssistantTurn) ||
    repeatsRecentPhrase(text, recentAssistantTurns.slice(0, -1));

  const reply = await ask(directive, profile.temperature);

  // The model can hand back an older reply with a few words swapped, which
  // freezes the scene. One retry with a directive that names the problem is
  // cheaper than showing the user a repeat, and a higher temperature shakes it
  // out of the same groove.
  if (!continuation && loops(reply)) {
    const retry = await ask(
      buildReplyDirective(chat.character.name, userName, { mustChange: true }),
      Math.min(1.15, profile.temperature + 0.2),
    );
    if (!loops(retry)) {
      return retry;
    }
  }

  return reply;
}
