import { z } from "zod";

// The persona is pasted into the system prompt, which is prefilled once per
// chat and cached afterwards. Keeping it short bounds the cold-start cost and
// leaves room in CONTEXT_BUDGET for the actual conversation.
export const USER_PERSONA_MAX_CHARS = 600;

export const userSettingsInputSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Add the name the character should call you.")
    .max(40, "Keep the name to 40 characters or fewer."),
  persona: z
    .string()
    .trim()
    .max(
      USER_PERSONA_MAX_CHARS,
      `Keep the persona to ${USER_PERSONA_MAX_CHARS} characters so it does not crowd out the chat history.`,
    ),
});

export type UserSettingsInput = z.infer<typeof userSettingsInputSchema>;
