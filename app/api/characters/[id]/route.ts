import { and, eq, or } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import {
  characterInputSchema,
  isUuid,
  toFieldErrors,
} from "@/lib/character-schema";
import { characterInputToDb, toCharacterDto } from "@/lib/characters";
import { db } from "@/lib/db";
import { characters } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Character not found." }, { status: 404 });
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    const [row] = await db
      .select()
      .from(characters)
      .where(
        and(
          eq(characters.id, id),
          or(
            eq(characters.visibility, "public"),
            eq(characters.userId, userId),
          ),
        ),
      )
      .limit(1);

    if (!row) {
      return notFound();
    }

    return NextResponse.json({ character: toCharacterDto(row, userId) });
  } catch (error) {
    console.error("GET /api/characters/[id] failed", error);
    return NextResponse.json(
      { error: "Could not load the character." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send the character as JSON." },
        { status: 400 },
      );
    }

    const parsed = characterInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Some fields need attention.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const [row] = await db
      .update(characters)
      .set({
        ...characterInputToDb(parsed.data),
        updatedAt: new Date(),
      })
      .where(and(eq(characters.id, id), eq(characters.userId, userId)))
      .returning();

    if (!row) {
      return notFound();
    }

    return NextResponse.json({ character: toCharacterDto(row, userId) });
  } catch (error) {
    console.error("PUT /api/characters/[id] failed", error);
    return NextResponse.json(
      { error: "Could not update the character." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return notFound();
    }

    const [row] = await db
      .delete(characters)
      .where(and(eq(characters.id, id), eq(characters.userId, userId)))
      .returning({ id: characters.id });

    if (!row) {
      return notFound();
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("DELETE /api/characters/[id] failed", error);
    return NextResponse.json(
      { error: "Could not delete the character." },
      { status: 500 },
    );
  }
}
