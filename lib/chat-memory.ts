export type ChatMemory = {
  scene: string;
  recent: string[];
  facts: string[];
  pinned: Array<{ id: string; text: string }>;
};

export const EMPTY_MEMORY: ChatMemory = {
  scene: "",
  recent: [],
  facts: [],
  pinned: [],
};

const MAX_FACTS = 8;
const MAX_PINNED = 4;
const MAX_RECENT = 3;
const MAX_FACT_CHARS = 90;
const MAX_PIN_CHARS = 220;
const MAX_SCENE_CHARS = 300;
const MAX_BEAT_CHARS = 90;
const MAX_PROMPT_CHARS = 1000;

const STOP_VALUES = new Set([
  "it",
  "that",
  "this",
  "you",
  "him",
  "her",
  "them",
  "me",
  "us",
  "everything",
  "nothing",
]);

type Pattern = {
  re: RegExp;
  build: (match: RegExpExecArray) => string;
};

const FACT_PATTERNS: Pattern[] = [
  {
    re: /\bmy (?:favou?rite|fave)\s+([a-z][a-z ]{0,30}?)\s+is\s+([^.!?\n]{2,60})/i,
    build: (match) => `Favorite ${clean(match[1])}: ${clean(match[2])}`,
  },
  {
    re: /\bI\s+(?:really\s+|absolutely\s+|just\s+|kinda\s+|kind of\s+)?(?:like|love|enjoy|adore|prefer)\s+([^.!?\n]{2,80})/i,
    build: (match) => `Likes: ${cleanFact(match[1])}`,
  },
  {
    re: /\bI\s+(?:really\s+)?(?:hate|dislike|can't stand|cannot stand)\s+([^.!?\n]{2,80})/i,
    build: (match) => `Dislikes: ${cleanFact(match[1])}`,
  },
  {
    re: /\bI\s+(?:don't|do not)\s+(?:like|want)\s+([^.!?\n]{2,80})/i,
    build: (match) => `Dislikes: ${cleanFact(match[1])}`,
  },
  {
    re: /\bmy name is\s+([^.!?\n]{2,40})/i,
    build: (match) => `Name: ${clean(match[1])}`,
  },
  {
    re: /\bI(?:'m| am) from\s+([^.!?\n]{2,40})/i,
    build: (match) => `From: ${clean(match[1])}`,
  },
];

const SCENE_PATTERNS: Pattern[] = [
  {
    re: /\b(?:I'm|I am|we're|we are)\s+(?:at|in|inside)\s+([^.!?\n]{2,50})/i,
    build: (match) => `At ${clean(match[1])}`,
  },
  {
    re: /\b(?:let's|lets)\s+(?:go|head)\s+to\s+([^.!?\n]{2,50})/i,
    build: (match) => `Heading to ${clean(match[1])}`,
  },
];

function clean(value: string) {
  return value
    .replace(/\s+/g, " ")
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/[.,;:!?]+$/g, "")
    .trim();
}

/**
 * A like often runs into another clause ("...coffee and I am at the library").
 * Take only the first clause so the location goes to the scene instead.
 */
function cleanFact(value: string) {
  return clean(value.split(/\s+(?:and|but)\s+(?=i\b)/i)[0] ?? value);
}

function clip(value: string, max: number) {
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

function isUseful(value: string) {
  const lower = value.toLowerCase();
  return value.length >= 2 && !STOP_VALUES.has(lower);
}

function addFact(facts: string[], fact: string) {
  const next = facts.filter(
    (existing) => existing.toLowerCase() !== fact.toLowerCase(),
  );
  next.push(fact);
  return next.slice(-MAX_FACTS);
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => clip(clean(item), MAX_FACT_CHARS))
    .filter(Boolean);
}

function recentList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => clip(clean(item), MAX_BEAT_CHARS))
    .filter(Boolean)
    .slice(-MAX_RECENT);
}

function pinList(value: unknown): ChatMemory["pinned"] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter(
      (item): item is { id: string; text: string } =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as { id?: unknown }).id === "string" &&
        typeof (item as { text?: unknown }).text === "string",
    )
    .map((item) => ({ id: item.id, text: clip(clean(item.text), MAX_PIN_CHARS) }))
    .filter((item) => item.text.length > 0)
    .slice(-MAX_PINNED);
}

/** Turns the raw jsonb column into a safe memory value. */
export function parseMemory(value: unknown): ChatMemory {
  if (typeof value !== "object" || value === null) {
    return EMPTY_MEMORY;
  }
  const raw = value as {
    scene?: unknown;
    recent?: unknown;
    facts?: unknown;
    pinned?: unknown;
  };
  return {
    scene:
      typeof raw.scene === "string"
        ? clip(clean(raw.scene), MAX_SCENE_CHARS)
        : "",
    recent: recentList(raw.recent),
    facts: stringList(raw.facts),
    pinned: pinList(raw.pinned),
  };
}

/**
 * Pulls only explicit, durable facts out of a user line. This runs on every
 * message and stays cheap, so it never adds a model call to the reply path.
 */
export function extractMemory(memory: ChatMemory, content: string): ChatMemory {
  let next: ChatMemory = {
    ...memory,
    facts: [...memory.facts],
    pinned: [...memory.pinned],
  };

  for (const pattern of FACT_PATTERNS) {
    const match = pattern.re.exec(content);
    if (!match) {
      continue;
    }
    const candidate = pattern.build(match);
    const value = candidate.split(": ").slice(1).join(": ");
    if (!isUseful(value)) {
      continue;
    }
    next = {
      ...next,
      facts: addFact(next.facts, clip(candidate, MAX_FACT_CHARS)),
    };
  }

  for (const pattern of SCENE_PATTERNS) {
    const match = pattern.re.exec(content);
    if (!match) {
      continue;
    }
    const value = clean(match[1]);
    if (!isUseful(value)) {
      continue;
    }
    next = { ...next, scene: clip(pattern.build(match), MAX_SCENE_CHARS) };
  }

  return next;
}

/**
 * One short line from a message. This is a free rolling recap, not a model
 * summary, so it adds no latency to the reply path. It is built from the user's
 * turns, not the reply, because a recap of the character's own openers made the
 * model copy its last three openings and loop.
 */
export function summarizeBeat(text: string): string {
  const flat = text.replace(/\*+/g, " ").replace(/\s+/g, " ").trim();
  if (!flat) {
    return "";
  }
  const sentences = flat
    .split(/(?<=[.!?…])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const best = sentences.reduce(
    (longest, sentence) =>
      wordCount(sentence) > wordCount(longest) ? sentence : longest,
    sentences[0] ?? flat,
  );
  // "*struggles*" carries no information for continuity. Only keep a beat that
  // actually says what the user did or changed.
  if (wordCount(best) < 4) {
    return "";
  }
  return clip(best, MAX_BEAT_CHARS);
}

function wordCount(value: string) {
  return value.split(/\s+/).filter(Boolean).length;
}

/** Replaces the scene state the model reads before every reply. */
export function setScene(memory: ChatMemory, scene: string): ChatMemory {
  return { ...memory, scene: clip(clean(scene), MAX_SCENE_CHARS) };
}

export function addRecentBeat(memory: ChatMemory, beat: string): ChatMemory {
  const value = clip(clean(beat), MAX_BEAT_CHARS);
  if (!value) {
    return memory;
  }
  const next = memory.recent.filter(
    (item) => item.toLowerCase() !== value.toLowerCase(),
  );
  next.push(value);
  return { ...memory, recent: next.slice(-MAX_RECENT) };
}

export function togglePinned(
  memory: ChatMemory,
  message: { id: string; content: string },
): { memory: ChatMemory; pinned: boolean } {
  const already = memory.pinned.some((item) => item.id === message.id);
  if (already) {
    return {
      memory: {
        ...memory,
        pinned: memory.pinned.filter((item) => item.id !== message.id),
      },
      pinned: false,
    };
  }

  const text = clip(message.content.replace(/\s+/g, " ").trim(), MAX_PIN_CHARS);
  if (!text) {
    return { memory, pinned: false };
  }

  return {
    memory: {
      ...memory,
      pinned: [...memory.pinned, { id: message.id, text }].slice(-MAX_PINNED),
    },
    pinned: true,
  };
}

export function forgetPin(memory: ChatMemory, messageId: string): ChatMemory {
  return {
    ...memory,
    pinned: memory.pinned.filter((item) => item.id !== messageId),
  };
}

export function forgetFact(memory: ChatMemory, fact: string): ChatMemory {
  return {
    ...memory,
    facts: memory.facts.filter((item) => item !== fact),
  };
}

/** Drops the recap line that was built from a message being deleted. */
export function forgetRecentBeat(
  memory: ChatMemory,
  content: string,
): ChatMemory {
  const beat = clip(clean(summarizeBeat(content)), MAX_BEAT_CHARS);
  if (!beat) {
    return memory;
  }
  return {
    ...memory,
    recent: memory.recent.filter((item) => item !== beat),
  };
}

/** The changing part. It rides on the newest user turn so the system prompt cache stays valid. */
export function formatRecentBeats(memory: ChatMemory): string {
  if (memory.recent.length === 0) {
    return "";
  }
  return `Recent beats (what the user already did, already true. Pick up from the last one, never replay them):\n${memory.recent
    .map((beat) => `- ${clip(beat, MAX_BEAT_CHARS)}`)
    .join("\n")}`;
}

/** Compact block injected into the system prompt. */
export function formatMemory(
  memory: ChatMemory,
  { includeRecent = true }: { includeRecent?: boolean } = {},
): string {
  const lines: string[] = [];

  if (memory.scene) {
    lines.push(`Scene: ${clip(memory.scene, MAX_SCENE_CHARS)}`);
  }

  if (includeRecent && memory.recent.length > 0) {
    lines.push(formatRecentBeats(memory));
  }

  const pinned = memory.pinned.slice(-3);
  if (pinned.length > 0) {
    lines.push(
      `Pinned details:\n${pinned
        .map((item) => `- ${clip(item.text, 110)}`)
        .join("\n")}`,
    );
  }

  if (memory.facts.length > 0) {
    lines.push(
      `Facts:\n${memory.facts
        .slice(-6)
        .map((fact) => `- ${clip(fact, 60)}`)
        .join("\n")}`,
    );
  }

  return clip(lines.join("\n"), MAX_PROMPT_CHARS);
}
