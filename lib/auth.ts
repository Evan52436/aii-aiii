import "server-only";

import { z } from "zod";

import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { LOCAL_USER_ID } from "@/lib/user";

export {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifySessionToken,
} from "@/lib/session-token";
export type { Session } from "@/lib/session-token";

const userIdSchema = z.string().uuid();

/**
 * Returns the current user id and guarantees that a matching users row exists.
 *
 * Contract for every server query and route handler:
 * - Never read a user id from the request body, query string, headers, or form.
 * - Always call this function and use its return value.
 * - "My" reads:    WHERE user_id = :userId
 * - Owned writes:  WHERE id = :id AND user_id = :userId
 * - Public reads:  WHERE visibility = 'public' OR user_id = :userId
 *
 * Profile login replaces the DEV_USER_ID fallback with the user read from the
 * signed session cookie. No other data-access code should need to change.
 */
export async function getCurrentUserId(): Promise<string> {
  const userId = userIdSchema.parse(
    process.env.DEV_USER_ID?.trim() || LOCAL_USER_ID,
  );

  await db.insert(users).values({ id: userId }).onConflictDoNothing();

  return userId;
}
