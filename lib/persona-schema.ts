import { z } from "zod";

// The persona is pasted into the system prompt, which is prefilled once per
// chat and cached afterwards. Keeping it short bounds the cold-start cost and
// leaves room in CONTEXT_BUDGET for the actual conversation.
export const USER_PERSONA_MAX_CHARS = 600;

export const PERSONA_NAME_MAX_CHARS = 40;

export const personaInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give this persona a label.")
    .max(
      PERSONA_NAME_MAX_CHARS,
      `Keep the label to ${PERSONA_NAME_MAX_CHARS} characters or fewer.`,
    ),
  displayName: z
    .string()
    .trim()
    .min(1, "Add the name the character should know you by.")
    .max(40, "Keep the name to 40 characters or fewer."),
  callName: z
    .string()
    .trim()
    .max(40, "Keep the call name to 40 characters or fewer.")
    .default(""),
  persona: z
    .string()
    .trim()
    .max(
      USER_PERSONA_MAX_CHARS,
      `Keep the persona to ${USER_PERSONA_MAX_CHARS} characters so it does not crowd out the chat history.`,
    ),
});

export type PersonaInput = z.infer<typeof personaInputSchema>;
