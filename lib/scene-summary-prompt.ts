export type SceneTurn = { role: "user" | "assistant"; content: string };

const MAX_INPUT_MESSAGES = 8;
const MAX_STATE_CHARS = 280;

export const SCENE_SYSTEM_PROMPT =
  "You describe roleplay scenes factually. You never write dialogue or actions.";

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

  const user = `Current note (may be out of date): ${previous || "(none yet)"}

Excerpt from a roleplay between ${characterName} and ${userName}:

${transcript}

In one or two sentences, under ${MAX_STATE_CHARS} characters, describe the situation as it is now. Start with what just changed. Then: where each person is, what is worn, restraints, props, and the mood. The newest lines outrank the older note: if the player moved the scene, the note must say the new place and drop the old props. Plain factual description. No dialogue, no quotes, no asterisks. If the scene ended or moved on, say so. Never invent a name or an event.`;

  return { system: SCENE_SYSTEM_PROMPT, user };
}

/** Strips the label a small model likes to add and keeps the state one line. */
export function cleanSceneSummary(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .replace(/^(?:current\s+)?(?:scene|state|note)(?:\s+summary)?\s*:\s*/i, "")
    .replace(/^["“']+|["”']+$/g, "")
    .replace(/^[-–—]\s*/, "")
    .trim()
    .slice(0, MAX_STATE_CHARS);
}
