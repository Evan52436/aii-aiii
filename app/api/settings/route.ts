import { NextResponse } from "next/server";

import { getCurrentUserId } from "@/lib/auth";
import { toFieldErrors } from "@/lib/character-schema";
import { userSettingsInputSchema } from "@/lib/settings-schema";
import { getUserProfile, saveUserProfile } from "@/lib/user-profile";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await getCurrentUserId();
    const profile = await getUserProfile(userId);

    return NextResponse.json({
      settings: {
        displayName: profile.displayName,
        persona: profile.persona,
      },
    });
  } catch (error) {
    console.error("GET /api/settings failed", error);
    return NextResponse.json(
      { error: "Could not load your persona." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const userId = await getCurrentUserId();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Send your settings as JSON." },
        { status: 400 },
      );
    }

    const parsed = userSettingsInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Check the highlighted fields.",
          fields: toFieldErrors(parsed.error),
        },
        { status: 400 },
      );
    }

    await saveUserProfile({
      userId,
      displayName: parsed.data.displayName,
      persona: parsed.data.persona,
    });

    return NextResponse.json({
      settings: {
        displayName: parsed.data.displayName,
        persona: parsed.data.persona,
      },
    });
  } catch (error) {
    console.error("PUT /api/settings failed", error);
    return NextResponse.json(
      { error: "Could not save your persona." },
      { status: 500 },
    );
  }
}
