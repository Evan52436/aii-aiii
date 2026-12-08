import {
  estimateTokens,
  REPLY_MAX_TOKENS,
  ROLEPLAY_RULES,
} from "@/lib/roleplay";

export const DEFAULT_CONTEXT_BUDGET = 6000;

export type PromptCharacter = {
  name: string;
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

export function buildSystemPrompt({
  character,
  userName,
  userPersona,
}: {
  character: PromptCharacter;
  userName: string;
  userPersona: string;
}): string {
  const sections = [ROLEPLAY_RULES(character.name, userName)];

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
      `Example dialogue:\n${fillPlaceholders(
        character.exampleDialogue.trim(),
        character.name,
        userName,
      )}`,
    );
  }

  if (userPersona.trim()) {
    sections.push(`About ${userName}:\n${userPersona.trim()}`);
  }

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

export function buildPromptMessages({
  systemPrompt,
  history,
  budget,
  reserve = REPLY_MAX_TOKENS,
}: {
  systemPrompt: string;
  history: PromptMessage[];
  budget: number;
  reserve?: number;
}): CompletionMessage[] {
  const fitted = fitHistoryToBudget({
    systemPrompt,
    history,
    budget,
    reserve,
  });

  return [{ role: "system", content: systemPrompt }, ...fitted];
}

export function parseContextBudget(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0
    ? Math.floor(parsed)
    : DEFAULT_CONTEXT_BUDGET;
}
