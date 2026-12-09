import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { userSettings, users } from "@/lib/db/schema";
import { REPLY_MAX_TOKENS } from "@/lib/roleplay";

export type UserProfile = {
  id: string;
  displayName: string;
  persona: string;
  temperature: number;
  maxTokens: number;
};

export async function getUserProfile(userId: string): Promise<UserProfile> {
  const [user] = await db
    .select({ displayName: users.displayName })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const [settings] = await db
    .select({
      displayName: userSettings.displayName,
      persona: userSettings.userPersona,
      temperature: userSettings.temperature,
      maxTokens: userSettings.maxTokens,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return {
    id: userId,
    displayName:
      settings?.displayName?.trim() ||
      user?.displayName?.trim() ||
      "User",
    persona: settings?.persona?.trim() ?? "",
    temperature: settings?.temperature ?? 0.9,
    maxTokens: settings?.maxTokens ?? REPLY_MAX_TOKENS,
  };
}

export async function saveUserProfile({
  userId,
  displayName,
  persona,
}: {
  userId: string;
  displayName: string;
  persona: string;
}): Promise<void> {
  await db
    .insert(userSettings)
    .values({
      userId,
      displayName,
      userPersona: persona,
    })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: { displayName, userPersona: persona },
    });
}
