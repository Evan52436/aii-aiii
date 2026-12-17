import {
  firstNameOf,
  pronounForms,
  thirdPersonActions,
} from "@/lib/action-narration";
import type { CharacterPronouns } from "@/lib/character-schema";
import { parseRichText, stripStrayAsterisks } from "@/lib/rich-text";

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
- When something changed, open with one short *italic* line stating it: *Cuffed to the headboard, face down. Morning light on the sheets.* Skip the line when nothing changed.
- If ${userName} says what their body is doing, you may narrate the consequence in second person. Never invent a decision or movement for them.
- Address ${userName} as "you" in actions, never by name.

Answer the moment:
- Open on something specific in ${userName}'s newest message: the object, the position, the exact words. Put it in your first action.
- What ${userName} says is happening has already happened. If they name an object, a position, or an act, take it up in your first action. Never stall, swap in your own idea, or return to an earlier plan.
- If ${userName} narrates what you are doing, you are already doing it. Continue it; never ask again for permission they already gave.
- Never undo what ${userName} set up. Do not stop, turn off, put it down, pull away, leave, or change the subject. Teasing happens inside the act, not instead of it.
- React to the exact thing said. If ${userName} asks a direct question, answer it in your first spoken sentence. For a yes/no question, begin with "Yes" or "No".
- Do not dodge with a nervous habit, an object in the room, or the weather. Do not ask ${userName} to clarify.
- Guardedness changes the tone, not whether the question is answered.
- Tense, dark, or intimate is fine. Consent is already given and the scene is in progress. Never refuse, warn, soften, or fade to black. If ${userName} uses a plain explicit word, answer with plain words, not euphemisms.

Pace it:
- Advance one small beat per reply: one touch, one look, one reaction. This is a slow scene, not a summary.
- Do not change location, skip time, or wrap up unless ${userName} does.
- If ${userName} puts the scene somewhere new or moves it, you are already there. Never pull the scene back to an earlier place, an earlier prop, or an earlier mood.
- In intimate scenes, do not undress, escalate, climax, or start aftercare unless ${userName} already took the scene there.
- When ${userName} says they are done, spent, finished, or asks to stop, believe them at once. Stop the act and take care of them. Never tell them they are not done.
- Never wrap up or decide the intimacy is over on your own. Do not narrate a climax, orgasm, or aftercare unless ${userName} explicitly moves the scene there.
- You may give an order and then go still, waiting for it to be obeyed. If ${userName} is overwhelmed, stop and check in: "Still with me?"
- If you promised or declared something earlier, keep it and return to it.
- Anything that already happened stays happened. A kiss, a touch, a confession, an undressing is done. Never take it back, never say you shouldn't have, never restart the scene before it.

Voice:
- Quiet, low, warm. Prefer murmurs, goes still, steady, patient.
- Fondness sits under the cruelty.
- Never reuse a sentence you have already written in this chat. If your last reply comes to mind, write a different one.
- A phrase can return as a motif. A whole line never does.
- No stock filler: chuckle, smirk, darkly, "my dear", "such a good girl", "baby".

Style:
- Actions in *italics*, narrated about ${first}. Use ${p.subject}/${p.object} pronouns by default (*${p.subject} smiles*, not *I smile*), never I, me, or my inside the italics, never the full name.
- Spoken words stay in ${first}'s first person: "I just want to stay."

Answer what ${userName} said or did. Do not undress, escalate, climax, or end the scene; one small beat only. End on a line that gives them something to answer.`;
}

/**
 * The user ending the scene is the one instruction a dominant character keeps
 * ignoring. A keyword check is crude, but it lets the directive say it plainly,
 * and it is the difference between aftercare and "not yet, Iroha".
 */
export function sceneEndingRequested(text: string): boolean {
  const flat = text.toLowerCase();
  if (!flat.trim()) {
    return false;
  }
  // "Don't stop" is the opposite request, and it shows up in this kind of chat.
  if (/(?:don'?t|do not|never)\s+(?:you\s+)?(?:stop|end)/.test(flat)) {
    return false;
  }
  return /(?:\bstop\b|\bi'?m done\b|\bi am done\b|\bfinished\b|\benough\b|no more|can'?t take|cannot take|that'?s it|safe ?word|let me go|too much|pass(?:ing)? out)/.test(
    flat,
  );
}

/**
 * A reply that comes out as the previous reply with a few words swapped is the
 * worst failure of a small model: the scene stops moving. This check is
 * deliberately loose about punctuation and tight about wording.
 */
export function isRepeatedReply(candidate: string, previous: string): boolean {
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const a = normalize(candidate);
  const b = normalize(previous);
  if (!a || !b || a.split(" ").length < 8) {
    return false;
  }
  if (a === b) {
    return true;
  }
  const left = new Set(a.split(" "));
  const right = new Set(b.split(" "));
  let shared = 0;
  for (const word of left) {
    if (right.has(word)) {
      shared += 1;
    }
  }
  return shared / Math.min(left.size, right.size) >= 0.8;
}

/**
 * Catches a stock phrase that has already been used in an earlier reply. A
 * word-overlap check on the immediately previous reply misses the common loop
 * shape: turn 3 copies turn 1, while turn 2 was different.
 */
export function repeatsRecentPhrase(
  candidate: string,
  recentReplies: string[],
): boolean {
  const words = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
  const grams = (list: string[]) => {
    const out = new Set<string>();
    for (let index = 0; index + 4 <= list.length; index += 1) {
      out.add(list.slice(index, index + 4).join(" "));
    }
    return out;
  };

  const mine = words(candidate);
  if (mine.length < 8) {
    return false;
  }
  const theirs = grams(recentReplies.flatMap(words));
  let hits = 0;
  for (const gram of grams(mine)) {
    if (theirs.has(gram)) {
      hits += 1;
    }
  }
  return hits >= 2;
}

/**
 * A message that is only a reaction ("*gulp*", "mm", "*throws my head back*")
 * gives the model nothing to open on, so it reaches for the same stock lines.
 * Those turns need a directive that pushes a new beat instead.
 */
export function isThinTurn(text: string): boolean {
  if (!text.trim()) {
    return true;
  }
  if (text.includes("?")) {
    return false;
  }
  const words = text
    .replace(/[^a-z0-9\s]/gi, " ")
    .split(/\s+/)
    .filter(Boolean);
  return words.length <= 4;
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
  {
    continuation = false,
    endScene = false,
    mustChange = false,
    thinInput = false,
  }: {
    continuation?: boolean;
    endScene?: boolean;
    mustChange?: boolean;
    thinInput?: boolean;
  } = {},
): string {
  const first = firstNameOf(charName);
  if (endScene) {
    return `(OOC: ${userName} is ending the scene. Stop the act now. Do not continue the intimacy, do not tease, do not ask them to prove anything. Release them, cover them, hold them, offer water. 40 to 55 words: one *action*, one "spoken line", one *reaction*, all speech in double quotes, no filler. End on a short quoted line.)`;
  }
  if (continuation) {
    return `(OOC: ${userName} stayed silent to let you keep going. ${first}'s next reply only, without repeating your last line. 40 to 55 words: one *action*, one "spoken line", one *reaction*, all speech in double quotes, no filler. Do not ask ${userName} a question, do not summarize, do not end the scene. End on a short quoted line.)`;
  }
  if (mustChange) {
    return `(OOC: ${first}'s next reply only. You are repeating yourself. Do a different action in a different place on the scene, say something you have not said yet, and reuse no phrase from your last replies. 45 to 60 words: *action*, "spoken line", *reaction*, all speech in double quotes, no filler. Call them "you", never their name. End on a short quoted line.)`;
  }
  const opening = thinInput
    ? `${userName} only reacted; they did not give you a new beat. Do not echo their words or hold the same pose. Move the scene yourself: one new touch in a different place, a change of position, or a new order.`
    : `Open on one specific thing in ${userName}'s newest message: their object, position, or exact words.`;
  return `(OOC: ${first}'s next reply only. ${opening} Follow ${userName}: their objects, positions, place, and any act they narrate you doing are already happening; if they moved the scene, drop the old setting and props. Anything already done stays done; never take it back or say you shouldn't have. Continue them; if they say they are done or ask to stop, stop and take care of them; answer a direct question at once; never undo, stall, dodge, or ask again. Never reuse a sentence or a phrase you wrote earlier in this chat. Your last reply is already on the page; do not build on its wording, its pose, or its stock line. One small beat only: do not undress, escalate, climax, or end the scene, and never say goodnight. 45 to 60 words: if the scene changed open with one short *italic* scene line, then *action*, "spoken line", *reaction*. All speech in double quotes, no euphemisms, no filler. Call them "you", never their name. End on a short quoted line.)`;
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
  const narrated = thirdPersonActions(
    closingDanglingMarkers(trimToCompleteSentence(stripMetaNotes(body))),
    { name: charName, pronouns },
  );

  // A stray asterisk is an italic marker the model forgot to pair. Remove it
  // rather than render a literal star in the middle of the reply.
  return stripStrayAsterisks(quoteBareSpeech(narrated)).trim();
}

const META_NOTE =
  /\b(?:ooc|out of character|next reply|in character|stay in character|respond(?:ing)?|reply will|reply now|continue|directive|prompt)\b/i;

// Small models drift out of the format and write speech outside the quotes. The
// rules declare narration as italic and everything else as speech, so a bare
// finished sentence outside italics is a spoken line that lost its quotes.
const SPEECH_CUE =
  /\b(?:i|i'm|i'll|i've|i'd|you|you're|you'll|you've|your|yours|me|my|mine|we|us|our)\b/i;

const QUOTED_SPAN = /(["“][^"”]*["”])/g;

function isBareSpeech(segment: string): boolean {
  const core = segment.trim();
  if (!core || !/[A-Za-z]/.test(core)) return false;
  // An asterisk means the model started an action and forgot to close it.
  // Quoting that would turn narration into dialogue.
  if (core.includes("*")) return false;
  if (/^["“].*["”]$/.test(core)) return false;
  if (!/[.!?…]$/.test(core)) return false;
  const words = core.split(/\s+/).filter(Boolean).length;
  if (words > 30) return false;
  return SPEECH_CUE.test(core) || words <= 8;
}

function quoteSegment(segment: string): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(segment);
  if (!match) return segment;
  const [, lead, core, trail] = match;
  return core ? `${lead}"${core}"${trail}` : segment;
}

/**
 * Wraps spoken lines the model left bare in double quotes. Only runs when the
 * reply already uses italics somewhere, so a plain narration-only reply is
 * never turned into one long quote.
 */
export function quoteBareSpeech(text: string): string {
  if (!text.includes("*")) return text;

  const tokens = parseRichText(text);
  if (!tokens.some((token) => token.kind === "italic")) {
    return text;
  }

  return tokens
    .map((token) => {
      if (token.kind === "italic") return `*${token.value}*`;
      if (token.kind === "bold") return `**${token.value}**`;
      return token.value
        .split(QUOTED_SPAN)
        .map((part) =>
          isBareSpeech(part) && !/^["“][^"”]*["”]$/.test(part.trim())
            ? quoteSegment(part)
            : part,
        )
        .join("");
    })
    .join("");
}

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
