import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { isUuid, toFieldErrors } from "@/lib/character-schema";
import { personaInputSchema } from "@/lib/persona-schema";
import { deletePersona, updatePersona } from "@/lib/personas-data";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function notFound() {
  return NextResponse.json({ error: "Persona not found." }, { status: 404 });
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

    const persona = await updatePersona(userId, id, parsed.data);
    if (!persona) {
      return notFound();
    }

    return NextResponse.json({ persona });
  } catch (error) {
    console.error("PUT /api/personas/[id] failed", error);
    return NextResponse.json(
      { error: "Could not save the persona." },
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

    const deleted = await deletePersona(userId, id);
    if (!deleted) {
      return notFound();
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/personas/[id] failed", error);
    return NextResponse.json(
      { error: "Could not delete the persona." },
      { status: 500 },
    );
  }
}
