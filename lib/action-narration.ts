import { parseRichText } from "@/lib/rich-text";

// Modal verbs and auxiliaries do not take a third-person -s.
const AUXILIARIES = new Set([
  "can",
  "can't",
  "cant",
  "cannot",
  "could",
  "couldn't",
  "couldnt",
  "will",
  "won't",
  "wont",
  "would",
  "wouldn't",
  "wouldnt",
  "shall",
  "should",
  "shouldn't",
  "shouldnt",
  "may",
  "might",
  "must",
  "ought",
  "did",
  "didn't",
  "didnt",
  "isn't",
  "isnt",
  "aren't",
  "arent",
  "wasn't",
  "wasnt",
  "had",
  "hadn't",
]);

// Present-tense forms that are irregular or would be mangled by the default
// -s / -es rules.
const SPECIAL_VERBS: Record<string, string> = {
  am: "is",
  are: "is",
  "aren't": "isn't",
  be: "is",
  do: "does",
  "don't": "doesn't",
  dont: "doesn't",
  have: "has",
  "haven't": "hasn't",
  havent: "hasn't",
  go: "goes",
};

// Common simple-past forms. They already read correctly after a name, so the
// converter must not add -s to them.
const PAST_FORMS = new Set([
  "was",
  "were",
  "had",
  "did",
  "went",
  "came",
  "saw",
  "said",
  "took",
  "gave",
  "made",
  "knew",
  "thought",
  "felt",
  "left",
  "found",
  "put",
  "ran",
  "sat",
  "stood",
  "held",
  "brought",
  "caught",
  "kept",
  "heard",
  "got",
  "told",
  "became",
  "began",
  "broke",
  "bought",
  "chose",
  "drank",
  "drove",
  "ate",
  "fell",
  "fought",
  "flew",
  "forgot",
  "grew",
  "led",
  "lost",
  "meant",
  "met",
  "paid",
  "read",
  "rose",
  "sent",
  "shook",
  "shut",
  "sang",
  "slept",
  "spoke",
  "spent",
  "stole",
  "struck",
  "swam",
  "taught",
  "threw",
  "understood",
  "woke",
  "wore",
  "won",
  "wrote",
]);

// "I just want" -> "Mara just wants"; the verb sits after the adverb.
const ADVERBS =
  "just|really|also|still|always|never|only|even|almost|barely|quietly|slowly|suddenly|immediately|gently|softly|finally|then|now|already|actually|simply|honestly|seriously|definitely|probably|usually|often|sometimes|maybe|perhaps|nearly|quickly|carefully|nervously|shyly|awkwardly|silently|eventually|instantly|reluctantly|slightly|briefly|deeply";

const SUBJECT_VERB =
  new RegExp(
    `\\bI\\b((?:\\s+(?:${ADVERBS}))*)(\\s+)([A-Za-z]+(?:['’][A-Za-z]+)?)`,
    "gi",
  );

// A second verb joined by "and" or a comma keeps the same subject:
// "I smile and take your hand" -> "Mara smiles and takes your hand".
const COORDINATED_VERB =
  /(\b(?:and|then|but)\b|,)(\s+)([A-Za-z]+(?:['’][A-Za-z]+)?)/gi;

const SKIP_WORDS = new Set([
  "the",
  "a",
  "an",
  "you",
  "he",
  "she",
  "it",
  "they",
  "we",
  "i",
  "my",
  "your",
  "his",
  "her",
  "their",
  "our",
  "this",
  "that",
  "these",
  "those",
  "not",
  "no",
  "so",
  "too",
  "very",
  "there",
  "here",
  ...ADVERBS.split("|"),
]);

function matchCase(source: string, replacement: string): string {
  if (source[0] === source[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function conjugate(verb: string): string {
  const lower = verb.toLowerCase();

  if (SPECIAL_VERBS[lower]) {
    return matchCase(verb, SPECIAL_VERBS[lower]);
  }
  if (AUXILIARIES.has(lower) || PAST_FORMS.has(lower)) {
    return verb;
  }
  // Past tense and participles already agree, and "I'm running" is handled by
  // the contraction pass before this runs.
  if (/ed$/i.test(lower) || /ing$/i.test(lower)) {
    return verb;
  }
  if (/[^aeiou]y$/i.test(lower)) {
    return `${verb.slice(0, -1)}ies`;
  }
  if (/(s|x|z|ch|sh|o)$/i.test(lower)) {
    return `${verb}es`;
  }
  return `${verb}s`;
}

function conjugateCoordinated(text: string): string {
  return text.replace(
    COORDINATED_VERB,
    (match, coordinator: string, space: string, word: string) => {
      // Proper nouns and pronouns are not verbs; a lowercase word after a
      // coordinator is overwhelmingly the second action verb.
      if (/^[A-Z]/.test(word)) {
        return match;
      }
      const lower = word.toLowerCase();
      if (
        SKIP_WORDS.has(lower) ||
        AUXILIARIES.has(lower) ||
        PAST_FORMS.has(lower) ||
        /ed$/i.test(lower) ||
        /ing$/i.test(lower)
      ) {
        return match;
      }
      return `${coordinator}${space}${conjugate(word)}`;
    },
  );
}

function possessive(name: string): string {
  return `${name}'s`;
}

/**
 * Rewrites one italic action span into third person. Only text inside the
 * asterisks is touched; spoken dialogue is left exactly as written.
 */
export function thirdPersonAction(text: string, charName: string): string {
  const hadSubject = /\bI\b/i.test(text);

  const converted = text
    .replace(/\bI['’]m\b/gi, () => `${charName} is`)
    .replace(/\bI['’]ve\b/gi, () => `${charName} has`)
    .replace(/\bI['’]ll\b/gi, () => `${charName} will`)
    .replace(/\bI['’]d\b/gi, () => `${charName} would`)
    .replace(
      SUBJECT_VERB,
      (_match, adverbs: string, space: string, verb: string) =>
        `${charName}${adverbs}${space}${conjugate(verb)}`,
    )
    .replace(/\bI\b/gi, () => charName)
    .replace(/\bmyself\b/gi, "themself")
    // "your hand in mine" needs a noun once the subject is a name.
    .replace(/\bin mine\b/gi, () => `in ${possessive(charName)} hand`)
    .replace(/\bmine\b/gi, () => possessive(charName))
    .replace(/\bmy\b/gi, () => possessive(charName))
    .replace(/\bme\b/gi, () => charName);

  return hadSubject ? conjugateCoordinated(converted) : converted;
}

/**
 * Converts first-person roleplay actions to third person while leaving spoken
 * words alone:
 *
 *   I smile. *I take your hand* "I just want to stay."
 *   I smile. *Mara takes your hand* "I just want to stay."
 *
 * The character name is used instead of he/she because the character record
 * does not store a gender.
 */
export function thirdPersonActions(text: string, charName: string): string {
  if (!text.includes("*")) {
    return text;
  }

  return parseRichText(text)
    .map((token) => {
      if (token.kind === "italic") {
        return `*${thirdPersonAction(token.value, charName)}*`;
      }
      if (token.kind === "bold") {
        return `**${token.value}**`;
      }
      return token.value;
    })
    .join("");
}
