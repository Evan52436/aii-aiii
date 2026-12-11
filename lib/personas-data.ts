import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { personas, userSettings } from "@/lib/db/schema";
import type { PersonaDto, PersonaSummary } from "@/lib/personas";
import type { PersonaInput } from "@/lib/persona-schema";

function toSummary(row: typeof personas.$inferSelect): PersonaSummary {
  return {
    id: row.id,
    name: row.name,
    display_name: row.displayName,
    call_name: row.callName,
    persona: row.persona,
  };
}

function toDto(
  row: typeof personas.$inferSelect,
  defaultPersonaId: string | null,
): PersonaDto {
  return {
    ...toSummary(row),
    is_default: row.id === defaultPersonaId,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

async function getDefaultPersonaId(userId: string): Promise<string | null> {
  const [settings] = await db
    .select({ defaultPersonaId: userSettings.defaultPersonaId })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return settings?.defaultPersonaId ?? null;
}

export async function listPersonas(userId: string): Promise<PersonaDto[]> {
  const [rows, defaultPersonaId] = await Promise.all([
    db
      .select()
      .from(personas)
      .where(eq(personas.userId, userId))
      .orderBy(asc(personas.createdAt), asc(personas.id)),
    getDefaultPersonaId(userId),
  ]);

  return rows.map((row) => toDto(row, defaultPersonaId));
}

export async function getPersonaForUser(
  userId: string,
  personaId: string,
): Promise<PersonaSummary | null> {
  const [row] = await db
    .select()
    .from(personas)
    .where(and(eq(personas.id, personaId), eq(personas.userId, userId)))
    .limit(1);

  return row ? toSummary(row) : null;
}

/**
 * The persona a chat falls back to when it has none assigned. The first
 * persona ever created is the natural default if user_settings has not
 * recorded one yet.
 */
export async function getDefaultPersona(
  userId: string,
): Promise<PersonaSummary | null> {
  const defaultPersonaId = await getDefaultPersonaId(userId);

  if (defaultPersonaId) {
    const persona = await getPersonaForUser(userId, defaultPersonaId);
    if (persona) {
      return persona;
    }
  }

  const [row] = await db
    .select()
    .from(personas)
    .where(eq(personas.userId, userId))
    .orderBy(asc(personas.createdAt), asc(personas.id))
    .limit(1);

  return row ? toSummary(row) : null;
}

export async function createPersona(
  userId: string,
  input: PersonaInput,
): Promise<PersonaDto> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(personas)
      .values({
        userId,
        name: input.name,
        displayName: input.displayName,
        callName: input.callName,
        persona: input.persona,
      })
      .returning();

    const [settings] = await tx
      .select({ defaultPersonaId: userSettings.defaultPersonaId })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);

    // Make the first persona the default so a chat always has an identity.
    const defaultPersonaId = settings?.defaultPersonaId ?? row.id;
    if (!settings?.defaultPersonaId) {
      await tx
        .insert(userSettings)
        .values({ userId, defaultPersonaId: row.id })
        .onConflictDoUpdate({
          target: userSettings.userId,
          set: { defaultPersonaId: row.id },
        });
    }

    return toDto(row, defaultPersonaId);
  });
}

export async function updatePersona(
  userId: string,
  personaId: string,
  input: PersonaInput,
): Promise<PersonaDto | null> {
  const [row] = await db
    .update(personas)
    .set({
      name: input.name,
      displayName: input.displayName,
      callName: input.callName,
      persona: input.persona,
      updatedAt: new Date(),
    })
    .where(and(eq(personas.id, personaId), eq(personas.userId, userId)))
    .returning();

  if (!row) {
    return null;
  }

  return toDto(row, await getDefaultPersonaId(userId));
}

export async function deletePersona(
  userId: string,
  personaId: string,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    // Read the default before deleting: user_settings.default_persona_id has
    // ON DELETE SET NULL, so the row is already null by the time the delete
    // returns.
    const [settings] = await tx
      .select({ defaultPersonaId: userSettings.defaultPersonaId })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);

    const wasDefault = settings?.defaultPersonaId === personaId;

    const [deleted] = await tx
      .delete(personas)
      .where(and(eq(personas.id, personaId), eq(personas.userId, userId)))
      .returning({ id: personas.id });

    if (!deleted) {
      return false;
    }

    if (!wasDefault) {
      return true;
    }

    // The deleted persona was the default. Promote the oldest remaining one,
    // or clear the default when this was the last persona.
    const [next] = await tx
      .select({ id: personas.id })
      .from(personas)
      .where(eq(personas.userId, userId))
      .orderBy(asc(personas.createdAt), asc(personas.id))
      .limit(1);

    await tx
      .update(userSettings)
      .set({ defaultPersonaId: next?.id ?? null })
      .where(eq(userSettings.userId, userId));

    return true;
  });
}

export async function setDefaultPersona(
  userId: string,
  personaId: string,
): Promise<boolean> {
  const persona = await getPersonaForUser(userId, personaId);
  if (!persona) {
    return false;
  }

  await db
    .insert(userSettings)
    .values({ userId, defaultPersonaId: personaId })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: { defaultPersonaId: personaId },
    });

  return true;
}
