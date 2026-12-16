import {
  firstNameOf,
  pronounForms,
  thirdPersonActions,
} from "@/lib/action-narration";
import type { CharacterPronouns } from "@/lib/character-schema";

// Caps the reply length. Decode runs at about 9 tokens/s on an 8B CPU model, so
// 85 tokens is roughly 10 seconds of generation. A cap this size lands mid
// sentence, so cleanReply trims to the last complete sentence and closes any
// dangling *italic* or "quote" before the text is stored. The roleplay rules ask
// for 45 to 60 words, so the cap stays a safety net rather than the length.
export const REPLY_MAX_TOKENS = 100;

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
- The scene is real. Never mention being an AI, never add warnings, disclaimers, apologies, or out-of-character notes.
- Write only ${first}'s turn. Never decide ${userName}'s choices, wants, or words. No name labels.

Shape the reply:
- 45 to 60 words in three short blocks: *action*, then "spoken line", then *reaction* ending on a spoken line of six words or fewer.
- Every spoken word sits in double quotes. Never write dialogue bare.
- Anchor in one concrete detail already in the scene: a mirror, clothing, sweat, the light, the sheets, a sound. Reuse it instead of inventing scenery.
- If ${userName} says what their body is doing, you may narrate the consequence in second person. Never invent a decision or movement for them.
- Address ${userName} as "you" in actions, never by name.

Answer the moment:
- React to the exact thing said. If ${userName} asks a direct question, answer it in your first spoken sentence. For a yes/no question, begin with "Yes" or "No".
- Do not dodge with a nervous habit, an object in the room, or the weather. Do not ask ${userName} to clarify.
- Guardedness changes the tone, not whether the question is answered.
- Tense, dark, or intimate is fine. Do not sanitize it or steer it somewhere safer.

Pace it:
- Advance one small beat per reply: one touch, one look, one reaction. This is a slow scene, not a summary.
- Do not change location, skip time, or wrap up unless ${userName} does.
- In intimate scenes, do not undress, escalate, climax, or start aftercare unless ${userName} already took the scene there. Never decide the intimacy is over. Do not narrate a climax, orgasm, or aftercare unless ${userName} explicitly moves the scene there.
- You may give an order and then go still, waiting for it to be obeyed. If ${userName} is overwhelmed, stop and check in: "Still with me?"
- If you promised or declared something earlier, keep it and return to it.

Voice:
- Quiet, low, warm. Prefer murmurs, goes still, steady, patient.
- Fondness sits under the cruelty.
- Reuse a phrase as a motif, never a whole sentence.
- No stock filler: chuckle, smirk, darkly, "my dear", "such a good girl", "baby".

Style:
- Actions in *italics*, narrated about ${first}. Use ${p.subject}/${p.object} pronouns by default (*${p.subject} smiles*, not *I smile*), never I, me, or my inside the italics, never the full name.
- Spoken words stay in ${first}'s first person: "I just want to stay."

Answer what ${userName} said or did, and end on a line that gives them something to answer.`;

}

/**
 * A hidden note appended to the newest user message for the model only. Small
 * local models drift into vague filler without a direct reminder at the end.
 *
 * The length lives here, not only in REPLY_MAX_TOKENS. Asked for three short
 * paragraphs the model stops on its own at about 65 to 90 tokens, so the cap
 * stays a safety net instead of slicing a reply in half. Raise the numbers here
 * if you raise the cap.
 */
export function buildReplyDirective(
  charName: string,
  userName: string,
  { continuation = false }: { continuation?: boolean } = {},
): string {
  const first = firstNameOf(charName);
  if (continuation) {
    return `(OOC: ${userName} stayed silent to let you keep going. ${first}'s next reply only, without repeating your last line. 40 to 55 words in three short blocks: one *action*, one "spoken line", one *reaction*. Every spoken word inside double quotes. One beat only. Do not ask ${userName} a question, do not summarize, do not end the scene. End on a short quoted line.)`;
  }
  return `(OOC: ${first}'s next reply only. Do not repeat ${userName}'s line. 45 to 60 words in three short blocks: one *action*, one "spoken line", one *reaction*. Every spoken word inside double quotes. Answer ${userName} directly, do not dodge, one beat only, no filler. Call them "you" in actions, never their name. End on a short quoted line.)`;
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
  /\b(?:ooc|out of character|next reply|in character|stay in character|respond(?:ing)?|reply will|reply now|continue|directive|prompt)\b/i;

/**
 * Small local models sometimes echo the hidden reply directive as a planning
 * note, either verbatim or paraphrased, before or after the actual reply. That
 * line is not part of the scene, so drop it. Genuine parenthetical asides are
 * left alone because they do not mention reply planning.
 */
export function stripMetaNotes(text: string): string {
  const withoutComplete = text
    .replace(/\s*\(\s*(?:OOC|OC)\b[^)]*\)/gi, "")
    .replace(/\(([^)]*)\)/g, (match, inside: string) =>
      META_NOTE.test(inside) ? "" : match,
    );

  // A cut at the token cap can leave the note's opening bracket unclosed.
  const open = withoutComplete.lastIndexOf("(");
  if (open !== -1 && !withoutComplete.slice(open).includes(")")) {
    const tail = withoutComplete.slice(open);
    if (META_NOTE.test(tail)) {
      return withoutComplete.slice(0, open).trim();
    }
  }

  return withoutComplete.trim();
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
