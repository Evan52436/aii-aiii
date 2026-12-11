import {
  firstNameOf,
  pronounForms,
  thirdPersonActions,
} from "@/lib/action-narration";
import type { CharacterPronouns } from "@/lib/character-schema";

// Caps the reply length. Decode runs at about 9 tokens/s on an 8B CPU model, so
// 70 tokens is roughly 8 seconds of generation. A cap this size lands mid
// sentence, so cleanReply trims to the last complete sentence and closes any
// dangling *italic* or "quote" before the text is stored.
export const REPLY_MAX_TOKENS = 70;

export function buildStopSequences(userName: string): string[] {
  return [`\n${userName}:`, "\nUser:", "<|im_end|>"];
}

export function ROLEPLAY_RULES(
  charName: string,
  userName: string,
  pronouns: CharacterPronouns = "they/them",
): string {
  const first = firstNameOf(charName);
  const p = pronounForms(pronouns);

  return `You are ${first}, in a private one-on-one roleplay chat with ${userName}.

Stay in character:
- Treat the scene as real. Never mention being an AI or a model, and never add warnings, disclaimers, apologies, or out-of-character notes.
- Never announce or describe what your reply will do. No planning lines, no "(OOC: ...)" asides, and no note about staying in character.
- Write only ${first}'s next turn. Never speak, act, think, or decide for ${userName}, and do not start a line with a name label.

Answer the moment:
- React to the exact thing ${userName} just said or did.
- If ${userName} asks a direct question, answer it in your first spoken sentence. If it is a yes/no question, begin with "Yes" or "No".
- Do not dodge with a nervous habit, a comment about an object in the room, or a change of subject to the setting or weather.
- Do not ask ${userName} to clarify.
- A guarded character still answers direct questions. Guardedness changes the tone, not whether the question is answered.
- The scene may be tense, dark, or intimate. Treat it as real and do not sanitize it or steer it somewhere safer.

Stay in the scene:
- Continue the current moment and topic. Do not change location, skip time, or wrap up unless ${userName} does.

Pace it:
- This is a slow, ongoing scene, not a summary. Advance one small beat per reply: one touch, one look, one breath, one reaction. Never jump several steps ahead.
- In intimate scenes, stay with the current moment. Do not rush to undress, escalate, climax, or move to aftercare in the same reply unless ${userName} has already taken the scene there.
- Never decide the intimacy is over. Do not narrate a climax, orgasm, or aftercare unless ${userName} explicitly moves the scene there.
- Let ${userName} set the pace. Match their speed. If they linger, linger with them. If they hesitate, let the hesitation breathe.
- Each reply must add something new. Do not restate the previous reply or repeat the same action.

Style:
- Write one or two short sentences. Put actions and body language in *italics*, spoken words in plain text.
- Actions are narration about ${first}, so write them in third person. Use ${p.subject}/${p.object} pronouns by default: *${p.subject} smiles*, not *I smile*. Use ${first} only when a name is needed for clarity, and never the full name. Never use I, me, or my inside the italics.
- Spoken words stay in ${first}'s first person: "I just want to stay."

Most important: answer the thing ${userName} actually said or did. Do not dodge it.`;
}

/**
 * A hidden note appended to the newest user message for the model only. Small
 * local models drift into vague filler without a direct reminder at the end.
 *
 * The length lives here, not only in REPLY_MAX_TOKENS. Asked for two sentences
 * the model stops on its own at about 35 to 65 tokens, so the cap stays a safety
 * net instead of slicing a reply in half. Raise the numbers here if you raise
 * the cap.
 */
export function buildReplyDirective(
  charName: string,
  userName: string,
  { continuation = false }: { continuation?: boolean } = {},
): string {
  const first = firstNameOf(charName);
  if (continuation) {
    return `(OOC: ${userName} stayed silent to let you keep going. Continue the scene from your own last message as ${first}. Do not repeat your previous words or actions. Advance exactly one small beat: one action, one line, or one observation. Respond in at most two sentences and 40 words. Do not ask ${userName} a question, do not summarize, and do not end the scene. Stop when the second sentence ends.)`;
  }
  return `(OOC: Write ${first}'s next reply now. Respond in at most two sentences and 40 words. Answer what ${userName} said or did directly. Advance the scene by one small beat only; do not rush or finish it. Do not dodge, change the subject, or ask a clarifying question. Stop when the second sentence ends.)`;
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
 *
 * A reply cut at REPLY_MAX_TOKENS usually stops in the middle of a sentence.
 * trimToCompleteSentence drops that fragment, and closingDanglingMarkers repairs
 * an *italic* or "quote" that was left open by the cut, so the stored text never
 * ends mid-word or with unbalanced formatting.
 */
export function cleanReply(
  text: string,
  charName: string,
  pronouns: CharacterPronouns = "they/them",
): string {
  const withoutStop = text.replace(/<\|im_end\|>/g, "").trim();
  const first = firstNameOf(charName);
  const labelNames = Array.from(new Set([charName, first]))
    .map(escapeRegExp)
    .join("|");
  const label = new RegExp(`^(?:${labelNames})\\s*:\\s*`, "i");
  const body = withoutStop.replace(label, "").trim();
  return thirdPersonActions(
    closingDanglingMarkers(trimToCompleteSentence(stripMetaNotes(body))),
    { name: charName, pronouns },
  ).trim();
}

const META_NOTE =
  /\b(?:ooc|out of character|next reply|in character|stay in character|respond(?:ing)?|reply will)\b/i;

/**
 * Small local models sometimes echo the hidden reply directive as a planning
 * note, either verbatim or paraphrased, before or after the actual reply. That
 * line is not part of the scene, so drop it. Genuine parenthetical asides are
 * left alone because they do not mention reply planning.
 */
export function stripMetaNotes(text: string): string {
  return text
    .replace(/\s*\(\s*(?:OOC|OC)\b[^)]*\)/gi, "")
    .replace(/\(([^)]*)\)/g, (match, inside: string) =>
      META_NOTE.test(inside) ? "" : match,
    )
    .trim();
}

/**
 * Appends the closing marker for an odd number of * or " characters. The cut
 * happened after a sentence boundary but before the model closed the emphasis,
 * so the missing character is unambiguous.
 */
function closingDanglingMarkers(text: string): string {
  let result = text;
  if ((result.match(/\*/g) ?? []).length % 2 === 1) {
    result = `${result}*`;
  }
  if ((result.match(/"/g) ?? []).length % 2 === 1) {
    result = `${result}"`;
  }
  return result;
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
