export type SceneTurn = { role: "user" | "assistant"; content: string };

const MAX_INPUT_MESSAGES = 6;
const MAX_STATE_CHARS = 300;

export const SCENE_SYSTEM_PROMPT =
  "You write terse scene notes. You never write dialogue or actions.";

const FIELD_ORDER = ["Place", "Position", "Worn", "Props", "Mood"] as const;

export function buildSceneSummaryPrompt({
  characterName,
  userName,
  previous,
  messages: turns,
}: {
  characterName: string;
  userName: string;
  previous: string;
  messages: SceneTurn[];
}): { system: string; user: string } {
  const transcript = turns
    .slice(-MAX_INPUT_MESSAGES)
    .map(
      (turn) =>
        `${turn.role === "user" ? userName : characterName}: ${turn.content}`,
    )
    .join("\n\n");

  const user = `Roleplay between ${characterName} and ${userName}. Update the note below so it matches the newest lines.

Previous note:
${previous || "(none)"}

Newest lines:
${transcript}

Answer with the updated note as a list of one-line fields. Keep what is still true, correct what changed, drop what is gone. The newest lines outrank the old note.
Place: where they are
Position: where each person is and what they are doing
Worn: clothing and restraints
Props: objects in play
Mood: the emotional tone

Use only what the lines or the previous note state. If a field is not stated, write "-". Never invent a name. Facts only, no dialogue, no quotes, no retelling.`;

  return { system: SCENE_SYSTEM_PROMPT, user };
}

/**
 * Turns the field list into one line the memory block can carry. Labels the
 * model adds and empty fields are dropped, and the result is clipped so the
 * note never crowds out the rest of the memory block.
 */
export function cleanSceneSummary(raw: string): string {
  const fields = new Map<string, string>();

  for (const line of raw.split(/\n+/)) {
    const match = /^\s*([A-Za-z]+)\s*:\s*(.*)$/.exec(line);
    if (!match) {
      continue;
    }
    const label = match[1].toLowerCase();
    const key = FIELD_ORDER.find((name) => name.toLowerCase() === label);
    if (!key) {
      continue;
    }
    const value = match[2]
      .replace(/["“”']/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[.。]+$/, "");
    if (!value || value === "-" || /^(?:none|unknown|n\/a)$/i.test(value)) {
      continue;
    }
    fields.set(key, value);
  }

  if (fields.size === 0) {
    return raw
      .replace(/\s+/g, " ")
      .replace(/^(?:current\s+)?(?:scene|state|note)(?:\s+summary)?\s*:\s*/i, "")
      .replace(/^["“']+|["”']+$/g, "")
      .replace(/^[-–—]\s*/, "")
      .trim()
      .slice(0, MAX_STATE_CHARS);
  }

  const joined = FIELD_ORDER.filter((key) => fields.has(key))
    .map((key) => `${key}: ${fields.get(key)}`)
    .join(" | ");

  return joined.slice(0, MAX_STATE_CHARS);
}
