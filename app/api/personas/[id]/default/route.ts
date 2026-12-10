import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { setDefaultPersona } from "@/lib/personas-data";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  try {
    const userId = await getCurrentUserId();
    const { id } = await context.params;

    if (!isUuid(id)) {
      return NextResponse.json(
        { error: "Persona not found." },
        { status: 404 },
      );
    }

    const updated = await setDefaultPersona(userId, id);
    if (!updated) {
      return NextResponse.json(
        { error: "Persona not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ default_persona_id: id });
  } catch (error) {
    console.error("POST /api/personas/[id]/default failed", error);
    return NextResponse.json(
      { error: "Could not change the default persona." },
      { status: 500 },
    );
  }
}
