import { createHash, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  createSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/session-token";
import { LOCAL_USER_ID } from "@/lib/user";

const loginSchema = z.object({
  password: z.string().min(1).max(256),
});

function passwordsMatch(input: string, expected: string) {
  const inputHash = createHash("sha256").update(input).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(inputHash, expectedHash);
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Send the password as JSON." },
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter your password." }, { status: 400 });
  }

  const expected = process.env.APP_PASSWORD;
  if (!expected) {
    return NextResponse.json(
      { error: "APP_PASSWORD is not configured on the server." },
      { status: 500 },
    );
  }

  if (!passwordsMatch(parsed.data.password, expected)) {
    return NextResponse.json(
      { error: "That password does not match." },
      { status: 401 },
    );
  }

  const token = await createSessionToken(LOCAL_USER_ID);
  const jar = await cookies();
  // The app is normally reached over plain HTTP on the Tailscale interface.
  // Mark the cookie Secure only when the request really arrived over HTTPS, or
  // browsers silently drop it and login appears to succeed without a session.
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const secure =
    forwardedProto === "https" ||
    new URL(request.url).protocol === "https:";
  jar.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return NextResponse.json({ ok: true });
}
