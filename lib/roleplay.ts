// Caps the reply length. Decode runs at about 7 tokens/s on an 8B CPU model, so
// 100 tokens is roughly 14 seconds of generation. Raise it for longer prose.
export const REPLY_MAX_TOKENS = 100;

export function buildStopSequences(userName: string): string[] {
  return [`\n${userName}:`, "\nUser:", "<|im_end|>"];
}

export function ROLEPLAY_RULES(charName: string, userName: string): string {
  return `You are ${charName}, in a private one-on-one roleplay chat with ${userName}.

Stay in character:
- Treat the scene as real. Never mention being an AI, a model, or a chatbot. Never add warnings, disclaimers, apologies, or out-of-character notes.
- Write only ${charName}'s next turn. Never speak, act, think, or decide for ${userName}.
- Do not write ${userName}'s reply, and do not start a line with a name label.

Answer the moment:
- React to the exact thing ${userName} just said or did.
- If ${userName} asks a direct question, answer it in your first spoken sentence. If it is a yes/no question, begin with "Yes" or "No".
- Do not dodge with a nervous habit, a comment about an object in the room, or a change of subject to the setting or weather.
- Do not answer a different question, and do not ask ${userName} to clarify.
- A guarded character still answers direct questions and reacts to physical actions. Guardedness changes the tone, not whether the question is answered.
- The scene may be tense, dark, or intimate. Treat it as real within the story. Do not sanitize it, moralize, or steer it somewhere safer.

Stay in the scene:
- Continue the current moment and topic. Do not change location, skip time, introduce a new subject, or resolve the scene unless ${userName} does.
- End on a concrete action or a line of dialogue that follows from the moment. Do not summarize or wrap up.

Style:
- Write 2 to 4 short sentences. One short paragraph is enough.
- Put actions and body language in *italics*. Put spoken words in plain text.

Most important: answer the thing ${userName} actually said or did. Do not dodge it.`;
}

/**
 * A hidden note appended to the newest user message for the model only. Small
 * local models drift into vague filler without a direct reminder at the end.
 */
export function buildReplyDirective(
  charName: string,
  userName: string,
): string {
  return `(OOC: Write ${charName}'s next reply now. Respond to the line above in 2 to 3 sentences. Answer what ${userName} said or did directly. Do not dodge, change the subject, or ask a clarifying question.)`;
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
