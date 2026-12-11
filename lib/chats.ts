export type ChatCharacterDto = {
  id: string;
  name: string;
  tagline: string;
  avatar_url: string | null;
};

export type ChatCharacterFullDto = ChatCharacterDto & {
  pronouns: CharacterPronouns;
  description: string;
  persona: string;
  example_dialogue: string;
};

export type ChatMessageDto = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

import type { PersonaSummary } from "@/lib/personas";
import type { CharacterPronouns } from "@/lib/character-schema";
import type { ChatMemory } from "@/lib/chat-memory";

export type ChatSummaryDto = {
  id: string;
  title: string;
  character: ChatCharacterDto;
  last_message: string | null;
  created_at: string;
  updated_at: string;
};

export type ChatDetailDto = Omit<ChatSummaryDto, "character"> & {
  character: ChatCharacterFullDto;
  persona: PersonaSummary | null;
  memory: ChatMemory;
  messages: ChatMessageDto[];
};
