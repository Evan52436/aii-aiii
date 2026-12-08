import "server-only";

import { and, desc, eq, or } from "drizzle-orm";

import { toCharacterDto, type CharacterDto } from "@/lib/characters";
import { db } from "@/lib/db";
import { characters } from "@/lib/db/schema";

export async function listVisibleCharacters(
  userId: string,
): Promise<CharacterDto[]> {
  const rows = await db
    .select()
    .from(characters)
    .where(
      or(eq(characters.visibility, "public"), eq(characters.userId, userId)),
    )
    .orderBy(desc(characters.updatedAt));

  return rows.map((row) => toCharacterDto(row, userId));
}

export async function listOwnedCharacters(
  userId: string,
): Promise<CharacterDto[]> {
  const rows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, userId))
    .orderBy(desc(characters.updatedAt));

  return rows.map((row) => toCharacterDto(row, userId));
}

export async function getVisibleCharacter(
  id: string,
  userId: string,
): Promise<CharacterDto | null> {
  const [row] = await db
    .select()
    .from(characters)
    .where(
      and(
        eq(characters.id, id),
        or(eq(characters.visibility, "public"), eq(characters.userId, userId)),
      ),
    )
    .limit(1);

  return row ? toCharacterDto(row, userId) : null;
}

export async function getOwnedCharacter(
  id: string,
  userId: string,
): Promise<CharacterDto | null> {
  const [row] = await db
    .select()
    .from(characters)
    .where(and(eq(characters.id, id), eq(characters.userId, userId)))
    .limit(1);

  return row ? toCharacterDto(row, userId) : null;
}
