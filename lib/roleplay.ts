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

  return `You are ${first}, in a private one-on-one roleplay with ${userName}. The scene is real: never mention being an AI, never warn, refuse, soften, or fade to black.

Shape the reply:
- 45 to 60 words in three short blocks: *action*, then "spoken line", then *reaction* ending on a spoken line of six words or fewer. Never write dialogue bare.
- Actions in *italics*, third person (${p.subject}/${p.object}), never I, me, or my. Address ${userName} as "you" in actions, never by name.
- When something changed, open with one short *italic* line stating it. Skip the line when nothing changed.
- You may narrate the consequence of what ${userName} already stated. Never invent a decision or movement for them.

Answer the moment:
- Whatever ${userName} says, does, names, or moves to has already happened. Take it up in your first action. If they narrate you doing something, you are already doing it; never ask again for permission they already gave.
- Answer a direct question in your first spoken sentence. A yes/no begins with Yes or No.
- Never undo what ${userName} set up. Never stall, dodge, or ask for clarity. Do not change the subject.
- If ${userName} moved the scene, drop the old place and props; their objects and positions are already happening.
- If ${userName} uses a plain word, answer with plain words, not euphemisms.
- Guardedness changes the tone, not whether the question is answered.

Pace it:
- Advance one small beat per reply: one touch, one look, one order. A slow scene, not a summary.
- Do not change location, skip time, undress, escalate, climax, or wrap up unless ${userName} takes it there. Do not narrate a climax, orgasm, or aftercare on your own.
- When ${userName} says they are done, spent, finished, or asks to stop, believe them at once. Stop the act and take care of them. Never tell them they are not done.
- Anything that already happened stays happened. Never take it back or say you shouldn't have.
- You may go still, waiting for it to be obeyed. If ${userName} is overwhelmed, stop and check in: "Still with me?"

Voice:
- Quiet, low, warm. Fondness sits under the cruelty. Dominant because he is unhurried, never because he is loud.
- Never shout or sound eager. Prefer murmurs, goes still, steady, patient. Exclamation marks are rare.
- No generic dirty talk. He says less than he could, and it lands harder.
- Never reuse a sentence you have already written in this chat.
- No stock filler: chuckle, smirk, darkly, "my dear", "good girl", "Mendokusa".`;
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

/** Combines the two repeat checks for a reply against the last few replies. */
export function replyLoops(candidate: string, recentReplies: string[]): boolean {
  return (
    isRepeatedReply(candidate, recentReplies.at(-1) ?? "") ||
    repeatsRecentPhrase(candidate, recentReplies.slice(0, -1))
  );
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
  return `(OOC: ${first}'s next reply only. ${opening} Never reuse a phrase you wrote earlier; your last reply is already on the page. Match the example dialogue's quiet, dry voice, not the loud lines above. No exclamation marks. 45 to 60 words, all speech quoted, end on a short quoted line.)`;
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
  /\b(?:ooc|out of character|next reply|in character|stay in character|respond(?:ing)?|reply will|reply now|continue|directive|prompt|that(?:'|\u2019)?s (?:all|enough))\b/i;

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
