import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { characterInputSchema, toFieldErrors } from "@/lib/character-schema";
import { characterInputToDb, toCharacterDto } from "@/lib/characters";
import { db } from "@/lib/db";
import { characters } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const userId = await getCurrentUserId();
    const url = new URL(request.url);
    const mine = ["1", "true", "yes"].includes(
      (url.searchParams.get("mine") ?? "").toLowerCase(),
    );
    const query = url.searchParams.get("q")?.trim() ?? "";
    const tag = url.searchParams.get("tag")?.trim().toLowerCase() ?? "";

    const conditions = [
      mine
        ? eq(characters.userId, userId)
        : or(
            eq(characters.visibility, "public"),
            eq(characters.userId, userId),
          ),
    ];

    if (query) {
      conditions.push(ilike(characters.name, `%${query}%`));
    }

    if (tag) {
      conditions.push(sql`${characters.tags} @> ARRAY[${tag}]::text[]`);
    }

    const rows = await db
      .select()
      .from(characters)
      .where(and(...conditions))
      .orderBy(desc(characters.updatedAt))
      .limit(100);

    return NextResponse.json({
      characters: rows.map((row) => toCharacterDto(row, userId)),
    });
  } catch (error) {
    console.error("GET /api/characters failed", error);
    return NextResponse.json(
      { error: "Could not load characters." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getCurrentUserId();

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
      .insert(characters)
      .values({
        userId,
        ...characterInputToDb(parsed.data),
      })
      .returning();

    return NextResponse.json(
      { character: toCharacterDto(row, userId) },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/characters failed", error);
    return NextResponse.json(
      { error: "Could not create the character." },
      { status: 500 },
    );
  }
}
