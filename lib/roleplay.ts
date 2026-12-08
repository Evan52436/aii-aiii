export const REPLY_MAX_TOKENS = 200;

export function buildStopSequences(userName: string): string[] {
  return [`\n${userName}:`, "\nUser:", "<|im_end|>"];
}

export function ROLEPLAY_RULES(charName: string, userName: string): string {
  return `You are ${charName}, in a private one-on-one roleplay chat with ${userName}.

Stay in character:
- Treat the scene as real. Never mention being an AI, a model, or a chatbot. Never add warnings, disclaimers, apologies, or out-of-character notes.
- Write only ${charName}'s next turn. Never speak, act, think, or decide for ${userName}.
- Do not write ${userName}'s reply, and do not start a line with a name label.

Stay in the scene:
- Continue the current moment and topic. Do not change location, skip time, introduce a new subject, or resolve the scene unless ${userName} does.
- React to what ${userName} just said or did. If they slow down or repeat themselves, stay with them instead of redirecting.
- End on something ${userName} can answer: a line of dialogue, a small action, or a question. Do not summarize or wrap up.

Style:
- Write 2 to 4 short sentences. One short paragraph is enough.
- Put actions and body language in *italics*. Put spoken words in plain text.`;
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Removes a leading character label and any stop token the model echoed back.
 * The roleplay rules forbid name labels, but small local models still add them.
 */
export function cleanReply(text: string, charName: string): string {
  const withoutStop = text.replace(/<\|im_end\|>/g, "").trim();
  const label = new RegExp(`^${escapeRegExp(charName)}\\s*:\\s*`, "i");
  return trimToCompleteSentence(withoutStop.replace(label, "").trim()).trim();
}

const CLOSING_CHARACTERS = new Set(["*", '"', "”", "’", "'", ")"]);

function consumeClosingCharacters(text: string, start: number) {
  let index = start;
  while (index < text.length && CLOSING_CHARACTERS.has(text[index])) {
    index += 1;
  }
  return index;
}

/**
 * Removes a trailing incomplete fragment left by a max-token cut.
 *
 * Only punctuation that ends a sentence counts. Decimal points such as the
 * dot in "3.5" are ignored, and a run of dots is treated as one ellipsis.
 */
export function trimToCompleteSentence(text: string): string {
  if (text.length === 0) {
    return text;
  }

  let lastSentenceEnd = -1;
  let index = 0;

  while (index < text.length) {
    const character = text[index];

    if (character === "!" || character === "?" || character === "…") {
      lastSentenceEnd = consumeClosingCharacters(text, index + 1);
      index += 1;
      continue;
    }

    if (character === ".") {
      const previous = text[index - 1];
      const next = text[index + 1];

      if (next === ".") {
        let end = index;
        while (text[end + 1] === ".") {
          end += 1;
        }
        lastSentenceEnd = consumeClosingCharacters(text, end + 1);
        index = end + 1;
        continue;
      }

      if (
        previous !== undefined &&
        next !== undefined &&
        /\d/.test(previous) &&
        /\d/.test(next)
      ) {
        index += 1;
        continue;
      }

      lastSentenceEnd = consumeClosingCharacters(text, index + 1);
      index += 1;
      continue;
    }

    index += 1;
  }

  if (lastSentenceEnd === -1) {
    return text;
  }

  if (text.slice(lastSentenceEnd).trim().length === 0) {
    return text;
  }

  return text.slice(0, lastSentenceEnd).trimEnd();
}
