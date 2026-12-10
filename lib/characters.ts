import {
  characterPronounsSchema,
  type CharacterInput,
  type CharacterPronouns,
  type CharacterVisibility,
} from "@/lib/character-schema";

export type CharacterDto = {
  id: string;
  name: string;
  pronouns: CharacterPronouns;
  tagline: string;
  description: string;
  persona: string;
  greeting: string;
  example_dialogue: string;
  avatar_url: string | null;
  tags: string[];
  visibility: CharacterVisibility;
  created_at: string;
  updated_at: string;
  is_owner: boolean;
};

export type CharacterRow = {
  id: string;
  userId: string;
  name: string;
  pronouns: string;
  tagline: string;
  description: string;
  persona: string;
  greeting: string;
  exampleDialogue: string;
  avatarUrl: string | null;
  tags: string[];
  visibility: CharacterVisibility;
  createdAt: Date;
  updatedAt: Date;
};

export function toCharacterDto(
  row: CharacterRow,
  currentUserId: string,
): CharacterDto {
  return {
    id: row.id,
    name: row.name,
    pronouns: characterPronounsSchema.parse(row.pronouns),
    tagline: row.tagline,
    description: row.description,
    persona: row.persona,
    greeting: row.greeting,
    example_dialogue: row.exampleDialogue,
    avatar_url: row.avatarUrl,
    tags: row.tags,
    visibility: row.visibility,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    is_owner: row.userId === currentUserId,
  };
}

export function characterInputToDb(input: CharacterInput) {
  return {
    name: input.name,
    pronouns: input.pronouns,
    tagline: input.tagline,
    description: input.description,
    persona: input.persona,
    greeting: input.greeting,
    exampleDialogue: input.example_dialogue,
    avatarUrl: input.avatar_url ?? null,
    tags: input.tags,
    visibility: input.visibility,
  };
}

export function duplicateCharacterName(name: string) {
  const suffix = " (copy)";
  return `${name.slice(0, 80 - suffix.length).trimEnd()}${suffix}`;
}
