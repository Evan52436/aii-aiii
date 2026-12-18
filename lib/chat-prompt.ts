import {
  estimateTokens,
  REPLY_MAX_TOKENS,
  repeatsRecentPhrase,
  ROLEPLAY_RULES,
} from "@/lib/roleplay";
import type { CharacterPronouns } from "@/lib/character-schema";

// Keep this well under the server's `-c` context. A prompt longer than the
// server context is rejected with HTTP 400 rather than truncated.
//
// The system prompt (character sheet, example dialogue, rules) takes about
// 1,000 tokens. A budget at or below that leaves no room for history, and the
// model then answers from the recap alone. The default keeps roughly six turns
// of history. A hosted deployment with a 60s request cap should lower this,
// since an 8B on CPU prefills at about 40 tokens/s.
export const DEFAULT_CONTEXT_BUDGET = 2400;

export type PromptCharacter = {
  name: string;
  pronouns: CharacterPronouns;
  tagline: string;
  description: string;
  persona: string;
  exampleDialogue: string;
};

export type PromptMessage = {
  role: "user" | "assistant";
  content: string;
};

export type CompletionMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function fillPlaceholders(
  text: string,
  charName: string,
  userName: string,
): string {
  return text
    .replace(/\{\{char\}\}/gi, () => charName)
    .replace(/\{\{user\}\}/gi, () => userName);
}

// Example dialogue is prepaid on every cold prompt. Long ones cost more prefill
// time than they buy in voice, so keep them to a couple of exchanges.
const EXAMPLE_DIALOGUE_MAX_CHARS = 600;

/**
 * Trims example dialogue at a line or sentence break so the clip never ends
 * mid-word. Returns the text unchanged when it already fits.
 */
function clipExampleDialogue(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= EXAMPLE_DIALOGUE_MAX_CHARS) return trimmed;

  const clipped = trimmed.slice(0, EXAMPLE_DIALOGUE_MAX_CHARS);
  const lastBreak = Math.max(
    clipped.lastIndexOf("\n"),
    clipped.lastIndexOf(". "),
  );

  return (lastBreak > 0 ? clipped.slice(0, lastBreak + 1) : clipped).trimEnd();
}

export function buildSystemPrompt({
  character,
  userName,
  userPersona,
  memory,
}: {
  character: PromptCharacter;
  userName: string;
  userPersona: string;
  memory?: string;
}): string {
  const sections: string[] = [];

  const sheet = [
    `Character: ${character.name}`,
    character.tagline.trim() ? `Tagline: ${character.tagline.trim()}` : "",
    character.description.trim()
      ? `Description:\n${character.description.trim()}`
      : "",
    `Persona:\n${character.persona.trim()}`,
  ].filter(Boolean);

  sections.push(sheet.join("\n"));

  if (character.exampleDialogue.trim()) {
    sections.push(
      `Example dialogue (style reference only, do not continue it):\n${fillPlaceholders(
        clipExampleDialogue(character.exampleDialogue),
        character.name,
        userName,
      )}`,
    );
  }

  if (userPersona.trim()) {
    sections.push(
      `About ${userName}:\n${fillPlaceholders(
        userPersona.trim(),
        character.name,
        userName,
      )}`,
    );
  }

  if (memory?.trim()) {
    sections.push(
      `What you remember from earlier (treat as true, do not quote it back):\n${memory.trim()}`,
    );
  }

  sections.push(
    ROLEPLAY_RULES(character.name, userName, character.pronouns),
  );

  return sections.join("\n\n");
}

/**
 * Keeps the newest messages that fit the remaining prompt budget. The newest
 * message is always kept even when it alone exceeds the budget, because
 * dropping it would leave the model with nothing to answer.
 */
export function fitHistoryToBudget({
  systemPrompt,
  history,
  budget,
  reserve = REPLY_MAX_TOKENS,
}: {
  systemPrompt: string;
  history: PromptMessage[];
  budget: number;
  reserve?: number;
}): PromptMessage[] {
  const safeBudget =
    Number.isFinite(budget) && budget > 0
      ? Math.floor(budget)
      : DEFAULT_CONTEXT_BUDGET;
  const available = Math.max(
    0,
    safeBudget - estimateTokens(systemPrompt) - Math.max(0, reserve),
  );

  const selected: PromptMessage[] = [];
  let used = 0;

  for (let index = history.length - 1; index >= 0; index -= 1) {
    const message = history[index];
    const cost = estimateTokens(message.content) + 4;

    if (selected.length > 0 && used + cost > available) {
      break;
    }

    selected.push(message);
    used += cost;

    if (selected.length === 1 && used > available) {
      break;
    }
  }

  return selected.reverse();
}

/**
 * Chat templates usually require the messages after the system prompt to
 * alternate user/assistant and to start with user. The stored greeting is an
 * assistant message. While it is still the only thing said, it is folded into
 * the system prompt as the opening. Once the user has spoken, the greeting is
 * dropped: it anchors the model to the first scene, and a small model will pull
 * receipts and an office back into a scene that moved elsewhere. Merging
 * consecutive same-role messages still happens either way.
 */
export function normalizePromptHistory({
  systemPrompt,
  history,
}: {
  systemPrompt: string;
  history: PromptMessage[];
}): { systemPrompt: string; history: PromptMessage[] } {
  const hasUserTurn = history.some((message) => message.role === "user");
  const opening: string[] = [];
  let index = 0;

  while (index < history.length && history[index].role === "assistant") {
    const content = history[index].content.trim();
    if (!hasUserTurn && content) {
      opening.push(content);
    }
    index += 1;
  }

  const merged: PromptMessage[] = [];
  for (; index < history.length; index += 1) {
    const message = history[index];
    const last = merged.at(-1);

    if (last && last.role === message.role) {
      last.content = `${last.content}\n\n${message.content}`;
    } else {
      merged.push({ ...message });
    }
  }

  const openingSection =
    opening.length > 0
      ? `\n\nThe chat opened with your greeting:\n${opening.join(
          "\n\n",
        )}\n\nThat greeting is already past. Continue from the newest message instead. Do not return to the greeting's place, props, or topic unless the user brings them up.`
      : "";

  return {
    systemPrompt: `${systemPrompt}${openingSection}`,
    history: merged,
  };
}

/**
 * A small model copies whatever phrasing is in front of it. When the same
 * beat has been written three times, the prompt holds three copies of the
 * stock line and the next reply copies it again. Older duplicates are dropped
 * from the model's history only; the chat itself is untouched.
 */
export function collapseRepeatedAssistant(
  history: PromptMessage[],
): PromptMessage[] {
  const seen: string[] = [];
  const out: PromptMessage[] = [];
  for (const message of history) {
    if (message.role === "assistant" && repeatsRecentPhrase(message.content, seen)) {
      continue;
    }
    if (message.role === "assistant") {
      seen.push(message.content);
    }
    out.push(message);
  }
  return out;
}

export function buildPromptMessages({
  systemPrompt,
  history,
  budget,
  reserve = REPLY_MAX_TOKENS,
  replyDirective,
}: {
  systemPrompt: string;
  history: PromptMessage[];
  budget: number;
  reserve?: number;
  replyDirective?: string;
}): CompletionMessage[] {
  const normalized = normalizePromptHistory({
    systemPrompt,
    history: collapseRepeatedAssistant(history),
  });
  const directiveCost = replyDirective
    ? estimateTokens(replyDirective)
    : 0;
  const fitted = fitHistoryToBudget({
    systemPrompt: normalized.systemPrompt,
    history: normalized.history,
    budget,
    reserve: reserve + directiveCost,
  });

  const prompt: CompletionMessage[] = [
    { role: "system", content: normalized.systemPrompt },
    ...fitted,
  ];

  if (replyDirective) {
    const last = prompt.at(-1);
    if (last?.role === "user") {
      prompt[prompt.length - 1] = {
        role: "user",
        content: `${last.content}\n\n${replyDirective}`,
      };
    }
  }

  return prompt;
}

export function parseContextBudget(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0
    ? Math.floor(parsed)
    : DEFAULT_CONTEXT_BUDGET;
}
