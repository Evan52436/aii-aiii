import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { toFieldErrors } from "@/lib/character-schema";
import { personaInputSchema } from "@/lib/persona-schema";
import { createPersona, listPersonas } from "@/lib/personas-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getCurrentUserId();
    const personas = await listPersonas(userId);

    return NextResponse.json({ personas });
  } catch (error) {
    console.error("GET /api/personas failed", error);
    return NextResponse.json(
      { error: "Could not load your personas." },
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
        { error: "Send the persona as JSON." },
        { status: 400 },
      );
    }

    const parsed = personaInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Check the highlighted fields.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    const persona = await createPersona(userId, parsed.data);

    return NextResponse.json({ persona }, { status: 201 });
  } catch (error) {
    console.error("POST /api/personas failed", error);
    return NextResponse.json(
      { error: "Could not create the persona." },
      { status: 500 },
    );
  }
}
