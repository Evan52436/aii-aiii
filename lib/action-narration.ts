import { parseRichText } from "@/lib/rich-text";
import type { CharacterPronouns } from "@/lib/character-schema";

export type PronounForms = {
  subject: string;
  object: string;
  possessive: string;
  possessivePronoun: string;
  reflexive: string;
};

const PRONOUN_FORMS: Record<CharacterPronouns, PronounForms> = {
  "she/her": {
    subject: "she",
    object: "her",
    possessive: "her",
    possessivePronoun: "hers",
    reflexive: "herself",
  },
  "he/him": {
    subject: "he",
    object: "him",
    possessive: "his",
    possessivePronoun: "his",
    reflexive: "himself",
  },
  "they/them": {
    subject: "they",
    object: "them",
    possessive: "their",
    possessivePronoun: "theirs",
    reflexive: "themself",
  },
};

export type NarrationCharacter = {
  name: string;
  pronouns?: CharacterPronouns;
};

/** Characters are called by their first name in conversation. */
export function firstNameOf(name: string): string {
  const trimmed = name.trim();
  return trimmed.split(/\s+/)[0] || trimmed;
}

export function pronounForms(pronouns: CharacterPronouns): PronounForms {
  return PRONOUN_FORMS[pronouns];
}

function resolveCharacter(character: string | NarrationCharacter) {
  const name = typeof character === "string" ? character : character.name;
  const pronouns =
    typeof character === "string" ? null : character.pronouns ?? null;
  const first = firstNameOf(name);
  const forms = pronouns ? pronounForms(pronouns) : null;

  return {
    name,
    first,
    forms,
    // A name is singular; "they" takes plural verb agreement.
    plural: pronouns === "they/them",
    subject: forms?.subject ?? first,
    object: forms?.object ?? first,
    possessive: forms?.possessive ?? `${first}'s`,
    possessivePronoun: forms?.possessivePronoun ?? `${first}'s`,
    reflexive: forms?.reflexive ?? "themself",
  };
}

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

// Plural ("they") forms that differ from the singular ones.
const PLURAL_VERBS: Record<string, string> = {
  am: "are",
  are: "are",
  is: "are",
  was: "were",
  "isn't": "aren't",
  isnt: "arent",
  "aren't": "aren't",
  arent: "arent",
  "wasn't": "weren't",
  wasnt: "werent",
  "hasn't": "haven't",
  hasnt: "havent",
  "doesn't": "don't",
  doesnt: "dont",
};

// Common simple-past forms. They already read correctly after a subject, so the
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

// "I just want" -> "she just wants"; the verb sits after the adverb.
const ADVERBS =
  "just|really|also|still|always|never|only|even|almost|barely|quietly|slowly|suddenly|immediately|gently|softly|finally|then|now|already|actually|simply|honestly|seriously|definitely|probably|usually|often|sometimes|maybe|perhaps|nearly|quickly|carefully|nervously|shyly|awkwardly|silently|eventually|instantly|reluctantly|slightly|briefly|deeply";

const SUBJECT_VERB =
  new RegExp(
    `\\bI\\b((?:\\s+(?:${ADVERBS}))*)(\\s+)([A-Za-z]+(?:['’][A-Za-z]+)?)`,
    "gi",
  );

// A second verb joined by "and" or a comma keeps the same subject:
// "I smile and take your hand" -> "she smiles and takes your hand".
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

function conjugate(verb: string, plural: boolean): string {
  const lower = verb.toLowerCase();

  if (plural) {
    // "they" uses the base form, apart from the irregular auxiliaries above.
    if (PLURAL_VERBS[lower]) {
      return matchCase(verb, PLURAL_VERBS[lower]);
    }
    return verb;
  }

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

function conjugateCoordinated(text: string, plural: boolean): string {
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
      return `${coordinator}${space}${conjugate(word, plural)}`;
    },
  );
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function shortenName(text: string, name: string, first: string): string {
  if (name === first || !name) {
    return text;
  }
  return text.replace(
    new RegExp(`\\b${escapeRegExp(name)}\\b`, "gi"),
    () => first,
  );
}

/**
 * Prefer pronouns over the character's name in narration. Only clear subject
 * positions and possessives are replaced, so "you pull Iroha close" keeps the
 * first name rather than becoming "you pull she close".
 */
function replaceNameReferences(
  text: string,
  subject: ReturnType<typeof resolveCharacter>,
): string {
  if (!subject.forms || !subject.first) {
    return text;
  }

  const name = escapeRegExp(subject.first);
  let result = text.replace(
    new RegExp(`\\b${name}['’]s\\b`, "gi"),
    () => subject.possessive,
  );

  // Sentence starts, and the subject position after common connectors.
  result = result.replace(
    new RegExp(`(^|[.!?…]["'”’]*\\s+)${name}\\b`, "gi"),
    (_match, prefix: string) => `${prefix}${subject.subject}`,
  );
  result = result.replace(
    new RegExp(
      `\\b(as|and|but|then|while|when|before|after|if|until)\\s+${name}\\b`,
      "gi",
    ),
    (_match, connector: string) => `${connector} ${subject.subject}`,
  );
  result = result.replace(
    new RegExp(`,\\s+${name}\\b`, "gi"),
    () => `, ${subject.subject}`,
  );

  return result;
}

/**
 * Rewrites one italic action span into third person. Only text inside the
 * asterisks is touched; spoken dialogue is left exactly as written.
 *
 * A character with pronouns uses them by default: "I smile" becomes "she
 * smiles". A full name is shortened to the first name, because "Iroha Natsume
 * takes your hand" reads like a formal introduction in the middle of a scene.
 */
export function thirdPersonAction(
  text: string,
  character: string | NarrationCharacter,
): string {
  const subject = resolveCharacter(character);
  const hadSubject = /\bI\b/i.test(text);
  const shortened = shortenName(text, subject.name, subject.first);
  const normalized = replaceNameReferences(shortened, subject);

  const converted = normalized
    .replace(/\bI['’]m\b/gi, () =>
      `${subject.subject} ${subject.plural ? "are" : "is"}`,
    )
    .replace(/\bI['’]ve\b/gi, () =>
      `${subject.subject} ${subject.plural ? "have" : "has"}`,
    )
    .replace(/\bI['’]ll\b/gi, () => `${subject.subject} will`)
    .replace(/\bI['’]d\b/gi, () => `${subject.subject} would`)
    .replace(
      SUBJECT_VERB,
      (_match, adverbs: string, space: string, verb: string) =>
        `${subject.subject}${adverbs}${space}${conjugate(verb, subject.plural)}`,
    )
    .replace(/\bI\b/gi, () => subject.subject)
    .replace(/\bmyself\b/gi, () => subject.reflexive)
    .replace(/\bmine\b/gi, () => subject.possessivePronoun)
    .replace(/\bmy\b/gi, () => subject.possessive)
    .replace(/\bme\b/gi, () => subject.object);

  return hadSubject
    ? conjugateCoordinated(converted, subject.plural)
    : converted;
}

/**
 * Converts first-person roleplay actions to third person while leaving spoken
 * words alone:
 *
 *   I smile. *I take your hand* "I just want to stay."
 *   I smile. *She takes your hand* "I just want to stay."
 *
 * With a character that has pronouns, actions use those pronouns. Without a
 * pronoun set, the first name stands in.
 */
export function thirdPersonActions(
  text: string,
  character: string | NarrationCharacter,
): string {
  if (!text.includes("*")) {
    return text;
  }

  return parseRichText(text)
    .map((token) => {
      if (token.kind === "italic") {
        return `*${thirdPersonAction(token.value, character)}*`;
      }
      if (token.kind === "bold") {
        return `**${token.value}**`;
      }
      return token.value;
    })
    .join("");
}
