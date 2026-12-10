import { z } from "zod";

export const startChatInputSchema = z.object({
  character_id: z.string().uuid("Choose a valid character."),
});

export const chatMessageInputSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Write a message.")
    .max(4000, "Messages must be 4000 characters or fewer."),
});

export type ChatMessageInput = z.infer<typeof chatMessageInputSchema>;

export const chatPersonaInputSchema = z.object({
  persona_id: z.string().uuid("Choose a valid persona."),
});
