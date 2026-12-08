# Greenroom — Milestone 2 handoff

Generated from the working tree. Every hand-written file changed or added in M2 is included below, with a path comment.

## File tree

- `.env.example`
- `app/(app)/characters/[id]/edit/loading.tsx`
- `app/(app)/characters/[id]/edit/page.tsx`
- `app/(app)/characters/[id]/loading.tsx`
- `app/(app)/characters/[id]/page.tsx`
- `app/(app)/characters/loading.tsx`
- `app/(app)/characters/page.tsx`
- `app/(app)/create/loading.tsx`
- `app/(app)/create/page.tsx`
- `app/(app)/layout.tsx`
- `app/(app)/loading.tsx`
- `app/(app)/page.tsx`
- `app/(app)/settings/page.tsx`
- `app/api/auth/login/route.ts`
- `app/api/characters/[id]/route.ts`
- `app/api/characters/route.ts`
- `app/error.tsx`
- `app/globals.css`
- `app/layout.tsx`
- `app/login/login-form.tsx`
- `app/login/page.tsx`
- `app/not-found.tsx`
- `components/brand.tsx`
- `components/character-actions.tsx`
- `components/character-browser.tsx`
- `components/character-card.tsx`
- `components/character-form.tsx`
- `components/coming-soon.tsx`
- `components/empty-state.tsx`
- `components/logout-button.tsx`
- `components/nav.tsx`
- `components/theme-toggle.tsx`
- `components/ui/avatar.tsx`
- `components/ui/button.tsx`
- `components/ui/card.tsx`
- `components/ui/input.tsx`
- `components/ui/modal.tsx`
- `components/ui/skeleton.tsx`
- `components/ui/tag.tsx`
- `components/ui/textarea.tsx`
- `components/ui/toast.tsx`
- `drizzle/0001_happy_lockheed.sql`
- `drizzle/meta/_journal.json`
- `lib/auth.ts`
- `lib/character-schema.ts`
- `lib/characters-data.ts`
- `lib/characters.ts`
- `lib/db/schema.ts`
- `lib/roleplay.test.ts`
- `lib/roleplay.ts`
- `lib/session-token.ts`
- `lib/session.ts`
- `middleware.ts`
- `package.json`
- `README.md`
- `tailwind.config.ts`

## Full files

### `.env.example`

````text
// path: .env.example
# Postgres connection string. Neon: copy the pooled connection string.
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require

# The single password that unlocks this deployment. Also signs the session cookie.
# Use a long random value in production.
APP_PASSWORD=change-me

# M2 development user id. Must be a UUID. M3 replaces this with the signed
# session profile. The matching users row is created on first use.
DEV_USER_ID=00000000-0000-4000-8000-000000000001

# Local KoboldCpp, or the public tunnel URL when deployed.
# Keep the /v1 suffix.
LLM_BASE_URL=http://localhost:5001/v1
LLM_API_KEY=
LLM_MODEL=koboldcpp
CONTEXT_BUDGET=6000
````

### `app/(app)/characters/[id]/edit/loading.tsx`

````tsx
// path: app/(app)/characters/[id]/edit/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function CharacterFormLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="mx-auto max-w-3xl">
      <span className="sr-only">Loading form</span>
      <Skeleton className="h-4 w-20" />
      <Skeleton className="mt-2 h-10 w-72 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      <div className="mt-6 space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5"
          >
            <Skeleton className="h-6 w-32" />
            <Skeleton className="mt-4 h-11 w-full" />
            <Skeleton className="mt-4 h-28 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
````

### `app/(app)/characters/[id]/edit/page.tsx`

````tsx
// path: app/(app)/characters/[id]/edit/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CharacterForm } from "@/components/character-form";
import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { getOwnedCharacter } from "@/lib/characters-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit character",
};

export default async function EditCharacterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

  const userId = await getCurrentUserId();
  const character = await getOwnedCharacter(id, userId);

  if (!character) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <p className="text-sm text-neutral-400">Edit</p>
        <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
          {character.name}
        </h1>
        <p className="mt-2 max-w-xl leading-7 text-neutral-400">
          Changes are saved to your database immediately.
        </p>
      </header>

      <CharacterForm mode="edit" initial={character} />
    </div>
  );
}
````

### `app/(app)/characters/[id]/loading.tsx`

````tsx
// path: app/(app)/characters/[id]/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function CharacterDetailLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="mx-auto max-w-3xl">
      <span className="sr-only">Loading character</span>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <Skeleton className="size-24 rounded-full" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-4 w-full max-w-md" />
          <Skeleton className="h-6 w-40 rounded-full" />
        </div>
      </div>
      <div className="mt-6 flex gap-3 border-y border-neutral-800 py-4">
        <Skeleton className="h-11 w-24 rounded-xl" />
        <Skeleton className="h-11 w-24 rounded-xl" />
      </div>
      <div className="mt-8 rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="mt-4 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-5/6" />
        <Skeleton className="mt-2 h-4 w-2/3" />
      </div>
    </div>
  );
}
````

### `app/(app)/characters/[id]/page.tsx`

````tsx
// path: app/(app)/characters/[id]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CharacterActions } from "@/components/character-actions";
import { Avatar } from "@/components/ui/avatar";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { getCurrentUserId } from "@/lib/auth";
import { isUuid } from "@/lib/character-schema";
import { getVisibleCharacter } from "@/lib/characters-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Character",
};

export default async function CharacterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

  const userId = await getCurrentUserId();
  const character = await getVisibleCharacter(id, userId);

  if (!character) {
    notFound();
  }

  return (
    <article className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar src={character.avatar_url} name={character.name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-3xl text-neutral-100 sm:text-4xl">
              {character.name}
            </h1>
            <span className="rounded-full border border-neutral-700 px-2.5 py-0.5 text-xs capitalize text-neutral-400">
              {character.visibility}
            </span>
          </div>
          {character.tagline ? (
            <p className="mt-2 text-lg leading-7 text-neutral-300">
              {character.tagline}
            </p>
          ) : null}
          {character.tags.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {character.tags.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-y border-neutral-800 py-4">
        <span title="Chat arrives in the next milestone">
          <Button
            type="button"
            disabled
            aria-label="Chat (available in the next milestone)"
            aria-describedby="chat-availability"
          >
            Chat
          </Button>
        </span>
        <span id="chat-availability" className="sr-only">
          Chat arrives in the next milestone.
        </span>
        {character.is_owner ? (
          <ButtonLink
            href={`/characters/${character.id}/edit`}
            variant="secondary"
          >
            Edit
          </ButtonLink>
        ) : null}
        <CharacterActions
          character={character}
          redirectAfterDelete
          showEdit={false}
        />
      </div>

      <Card className="mt-8 p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">About</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-neutral-300">
          {character.description || "No description yet."}
        </p>
      </Card>
    </article>
  );
}
````

### `app/(app)/characters/loading.tsx`

````tsx
// path: app/(app)/characters/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function CharacterListLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading characters</span>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-10 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4"
          >
            <div className="flex items-start gap-3">
              <Skeleton className="size-12 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-14 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-9 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
````

### `app/(app)/characters/page.tsx`

````tsx
// path: app/(app)/characters/page.tsx
import { Users } from "lucide-react";
import type { Metadata } from "next";

import { CharacterBrowser } from "@/components/character-browser";
import { EmptyState } from "@/components/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUserId } from "@/lib/auth";
import { listOwnedCharacters } from "@/lib/characters-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Characters",
};

export default async function CharactersPage() {
  const userId = await getCurrentUserId();
  const characters = await listOwnedCharacters(userId);

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-neutral-400">My Characters</p>
          <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
            Your cast
          </h1>
          <p className="mt-2 max-w-xl leading-7 text-neutral-400">
            Everything you have written, whether it is public or private.
          </p>
        </div>
        <ButtonLink href="/create">New character</ButtonLink>
      </header>

      {characters.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Users}
            title="You have not created a character yet"
            description="Start with a name and a voice. You can edit everything later, and duplicate a character once you have one you like."
            action={<ButtonLink href="/create">Create a character</ButtonLink>}
          />
        </div>
      ) : (
        <CharacterBrowser characters={characters} mode="mine" />
      )}
    </div>
  );
}
````

### `app/(app)/create/loading.tsx`

````tsx
// path: app/(app)/create/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function CharacterFormLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="mx-auto max-w-3xl">
      <span className="sr-only">Loading form</span>
      <Skeleton className="h-4 w-20" />
      <Skeleton className="mt-2 h-10 w-72 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      <div className="mt-6 space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5"
          >
            <Skeleton className="h-6 w-32" />
            <Skeleton className="mt-4 h-11 w-full" />
            <Skeleton className="mt-4 h-28 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
````

### `app/(app)/create/page.tsx`

````tsx
// path: app/(app)/create/page.tsx
import type { Metadata } from "next";

import { CharacterForm } from "@/components/character-form";

export const metadata: Metadata = {
  title: "Create a character",
};

export default function CreateCharacterPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <p className="text-sm text-neutral-400">Create</p>
        <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
          A new character
        </h1>
        <p className="mt-2 max-w-xl leading-7 text-neutral-400">
          The name and persona are required. Everything else can wait until
          later.
        </p>
      </header>

      <CharacterForm mode="create" />
    </div>
  );
}
````

### `app/(app)/layout.tsx`

````tsx
// path: app/(app)/layout.tsx
import Link from "next/link";

import { DesktopRail, MobileHeader, MobileTabBar } from "@/components/nav";
import { ToastProvider } from "@/components/ui/toast";
import { requireSession } from "@/lib/session";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession();

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-neutral-950 text-neutral-100">
        <Link href="#main" className="skip-link">
          Skip to content
        </Link>

        <DesktopRail />
        <MobileHeader />

        <main id="main" className="md:pl-[76px]">
          <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
            {children}
          </div>
        </main>

        <MobileTabBar />
      </div>
    </ToastProvider>
  );
}
````

### `app/(app)/loading.tsx`

````tsx
// path: app/(app)/loading.tsx
import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-3 h-10 w-72 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4"
          >
            <div className="flex items-start gap-3">
              <Skeleton className="size-12 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </div>
            <Skeleton className="mt-4 h-9 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
````

### `app/(app)/page.tsx`

````tsx
// path: app/(app)/page.tsx
import { Users } from "lucide-react";
import type { Metadata } from "next";

import { CharacterBrowser } from "@/components/character-browser";
import { EmptyState } from "@/components/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUserId } from "@/lib/auth";
import { listVisibleCharacters } from "@/lib/characters-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Discover",
};

export default async function DiscoverPage() {
  const userId = await getCurrentUserId();
  const characters = await listVisibleCharacters(userId);

  return (
    <div>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-neutral-400">Discover</p>
          <h1 className="mt-1 font-serif text-3xl text-neutral-100 sm:text-4xl">
            Characters
          </h1>
          <p className="mt-2 max-w-xl leading-7 text-neutral-400">
            Public characters and the ones you have written.
          </p>
        </div>
        <ButtonLink href="/create">New character</ButtonLink>
      </header>

      {characters.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Users}
            title="No characters yet"
            description="Write the first character. Give them a name, a voice, and a greeting, then they will appear here and in My Characters."
            action={<ButtonLink href="/create">Create a character</ButtonLink>}
          />
        </div>
      ) : (
        <CharacterBrowser characters={characters} mode="discover" />
      )}
    </div>
  );
}
````

### `app/(app)/settings/page.tsx`

````tsx
// path: app/(app)/settings/page.tsx
import type { Metadata } from "next";

import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="max-w-2xl">
      <header>
        <h1 className="font-serif text-3xl sm:text-4xl">Settings</h1>
        <p className="mt-2 leading-7 text-muted">
          How this greenroom looks, who can enter, and how the model answers.
        </p>
      </header>

      <div className="mt-8 space-y-4">
        <section
          aria-labelledby="appearance-heading"
          className="rounded-2xl border border-border bg-surface p-5 md:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="appearance-heading" className="font-serif text-xl">
                Appearance
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Dark is the default. Light inverts the same neutral palette.
              </p>
            </div>
            <ThemeToggle />
          </div>
        </section>

        <section
          aria-labelledby="account-heading"
          className="rounded-2xl border border-border bg-surface p-5 md:p-6"
        >
          <h2 id="account-heading" className="font-serif text-xl">
            Account
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            This build has one shared password and one local user. Sessions last
            seven days.
          </p>
          <div className="mt-4">
            <LogoutButton />
          </div>
        </section>

        <section
          aria-labelledby="defaults-heading"
          className="rounded-2xl border border-dashed border-border p-5 md:p-6"
        >
          <h2 id="defaults-heading" className="font-serif text-xl">
            Chat defaults
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Display name, your persona, temperature, and max tokens will be
            saved here.
          </p>
          <p className="mt-3 text-sm text-muted">
            Editing arrives with the chat settings drawer.
          </p>
        </section>
      </div>
    </div>
  );
}
````

### `app/api/auth/login/route.ts`

````ts
// path: app/api/auth/login/route.ts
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
  jar.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return NextResponse.json({ ok: true });
}
````

### `app/api/characters/[id]/route.ts`

````ts
// path: app/api/characters/[id]/route.ts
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
````

### `app/api/characters/route.ts`

````ts
// path: app/api/characters/route.ts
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
````

### `app/error.tsx`

````tsx
// path: app/error.tsx
"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { buttonStyles } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-dvh place-items-center bg-neutral-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-6 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-800 text-neutral-300">
          <AlertTriangle className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-serif text-2xl text-neutral-100">
          Something broke backstage.
        </h1>
        <p className="mt-2 text-sm leading-6 text-neutral-400">
          The page could not finish loading. Try again, or head back to the
          greenroom.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className={buttonStyles({ variant: "primary" })}
          >
            Try again
          </button>
          <Link href="/" className={buttonStyles({ variant: "secondary" })}>
            Back to the greenroom
          </Link>
        </div>
      </div>
    </main>
  );
}
````

### `app/globals.css`

````css
// path: app/globals.css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    color-scheme: dark;
    --neutral-50: 250 250 250;
    --neutral-100: 245 245 245;
    --neutral-200: 229 229 229;
    --neutral-300: 212 212 212;
    --neutral-400: 163 163 163;
    --neutral-500: 115 115 115;
    --neutral-600: 82 82 82;
    --neutral-700: 64 64 64;
    --neutral-800: 38 38 38;
    --neutral-900: 23 23 23;
    --neutral-950: 10 10 10;
    --bg: var(--neutral-950);
    --surface: var(--neutral-900);
    --surface-2: var(--neutral-800);
    --border: var(--neutral-800);
    --fg: var(--neutral-100);
    --muted: var(--neutral-400);
    --ring: var(--neutral-400);
  }

  html.light {
    color-scheme: light;
    --neutral-50: 10 10 10;
    --neutral-100: 23 23 23;
    --neutral-200: 38 38 38;
    --neutral-300: 64 64 64;
    --neutral-400: 82 82 82;
    --neutral-500: 115 115 115;
    --neutral-600: 163 163 163;
    --neutral-700: 212 212 212;
    --neutral-800: 229 229 229;
    --neutral-900: 255 255 255;
    --neutral-950: 250 250 250;
    --bg: var(--neutral-950);
    --surface: var(--neutral-900);
    --surface-2: var(--neutral-800);
    --border: var(--neutral-800);
    --fg: var(--neutral-100);
    --muted: var(--neutral-400);
    --ring: 115 115 115;
  }

  * {
    border-color: rgb(var(--border));
  }

  html {
    scroll-behavior: smooth;
    -webkit-text-size-adjust: 100%;
    -webkit-tap-highlight-color: transparent;
  }

  a,
  button,
  [role="button"],
  summary,
  select,
  label[for] {
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }

  body {
    @apply bg-bg font-sans text-fg antialiased;
  }

  a[href],
  button,
  [role="button"],
  summary,
  select,
  label[for] {
    cursor: pointer;
  }

  button:disabled,
  [aria-disabled="true"] {
    cursor: not-allowed;
  }

  [aria-invalid="true"] {
    border-color: rgb(var(--neutral-500));
  }

  :focus-visible {
    outline: 2px solid rgb(var(--ring));
    outline-offset: 2px;
  }

  ::selection {
    background: rgb(var(--muted) / 0.35);
    color: rgb(var(--fg));
  }

  * {
    scrollbar-width: thin;
    scrollbar-color: rgb(var(--border)) transparent;
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
}

@layer components {
  .skip-link {
    @apply sr-only;
  }

  .skip-link:focus {
    @apply not-sr-only fixed left-4 top-4 z-50 rounded-xl bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-950;
  }
}
````

### `app/layout.tsx`

````tsx
// path: app/layout.tsx
import type { Metadata, Viewport } from "next";

import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";

const themeScript = `(function(){try{var t=localStorage.getItem("greenroom-theme");if(t==="light"){document.documentElement.classList.add("light");document.documentElement.style.colorScheme="light";}}catch(e){}})();`;

export const metadata: Metadata = {
  title: {
    default: "Greenroom",
    template: "%s | Greenroom",
  },
  description:
    "A private greenroom for the characters you write and the conversations you keep.",
  applicationName: "Greenroom",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0a0a",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
````

### `app/login/login-form.tsx`

````tsx
// path: app/login/login-form.tsx
"use client";

import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setError(data?.error ?? "Could not open the door. Try again.");
        setPending(false);
        return;
      }

      router.replace(next);
      router.refresh();
    } catch {
      setError("The server did not answer. Check your connection.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
      <div>
        <label htmlFor="password" className="text-sm font-medium text-neutral-200">
          Password
        </label>
        <div className="relative mt-1.5">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "password-error" : undefined}
            className="h-12 w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3 pr-14 text-base text-neutral-100 placeholder:text-neutral-500"
            placeholder="Your password"
          />
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? "Hide password" : "Show password"}
            title={visible ? "Hide password" : "Show password"}
            className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-neutral-400 transition-colors hover:text-neutral-100"
          >
            {visible ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {error ? (
        <p
          id="password-error"
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || password.length === 0}
        className={cn(buttonStyles(), "w-full")}
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Checking
          </>
        ) : (
          "Unlock the greenroom"
        )}
      </button>
    </form>
  );
}
````

### `app/login/page.tsx`

````tsx
// path: app/login/page.tsx
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSession } from "@/lib/session";
import { safeNextPath } from "@/lib/utils";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Enter",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(
    Array.isArray(params.next) ? params.next[0] : params.next,
  );
  const session = await getSession();

  if (session) {
    redirect(next);
  }

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden px-4 py-6 sm:px-6">
      <div className="relative mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="inline-flex items-center gap-2.5">
          <BrandMark />
          <span className="font-serif text-lg font-semibold tracking-tight text-neutral-100">
            Greenroom
          </span>
        </div>
        <ThemeToggle />
      </div>

      <div className="relative mx-auto flex w-full max-w-5xl flex-1 items-center py-10">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="max-w-lg">
            <p className="font-serif text-base italic text-neutral-400">
              Backstage
            </p>
            <h1 className="mt-3 text-balance font-serif text-4xl leading-[1.05] text-neutral-100 sm:text-5xl">
              Your characters are waiting.
            </h1>
            <p className="mt-4 max-w-md text-base leading-7 text-neutral-400">
              Write a persona, give it a voice, and step into the conversation.
              The model answers from your address, not someone else&apos;s.
            </p>
          </div>

          <div className="w-full max-w-md justify-self-end rounded-2xl border border-neutral-800 bg-neutral-900 p-5 sm:p-6">
            <h2 className="font-serif text-2xl text-neutral-100">The door</h2>
            <p className="mt-1 text-sm text-neutral-400">
              One password unlocks this greenroom.
            </p>

            <LoginForm next={next} />

            <p className="mt-5 text-xs leading-5 text-neutral-400">
              The session lasts seven days. Changing APP_PASSWORD signs every
              device out.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
````

### `app/not-found.tsx`

````tsx
// path: app/not-found.tsx
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-neutral-950 px-4">
      <div className="w-full max-w-md text-center">
        <p className="font-serif text-sm italic text-neutral-400">
          Nothing backstage
        </p>
        <h1 className="mt-2 font-serif text-3xl text-neutral-100 sm:text-4xl">
          This door does not exist.
        </h1>
        <p className="mt-3 leading-7 text-neutral-400">
          The address may be wrong, or the page may have moved.
        </p>
        <Link href="/" className={buttonStyles({ className: "mt-6" })}>
          Back to the greenroom
        </Link>
      </div>
    </main>
  );
}
````

### `components/brand.tsx`

````tsx
// path: components/brand.tsx
import Link from "next/link";

import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-[11px] bg-neutral-100 text-neutral-950",
        className,
      )}
    >
      <span className="font-serif text-[22px] font-semibold leading-none">g</span>
    </span>
  );
}

export function Brand({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="Greenroom, home"
      className={cn("inline-flex items-center gap-2.5 rounded-lg", className)}
    >
      <BrandMark />
      <span className="font-serif text-lg font-semibold tracking-tight text-neutral-100">
        Greenroom
      </span>
    </Link>
  );
}
````

### `components/character-actions.tsx`

````tsx
// path: components/character-actions.tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { duplicateCharacterName, type CharacterDto } from "@/lib/characters";

type ApiError = {
  error?: string;
};

export function CharacterActions({
  character,
  redirectAfterDelete = false,
  compact = false,
  showEdit = true,
}: {
  character: CharacterDto;
  redirectAfterDelete?: boolean;
  compact?: boolean;
  showEdit?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function duplicateCharacter() {
    setDuplicating(true);

    try {
      const response = await fetch("/api/characters", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: duplicateCharacterName(character.name),
          tagline: character.tagline,
          description: character.description,
          persona: character.persona,
          greeting: character.greeting,
          example_dialogue: character.example_dialogue,
          avatar_url: character.avatar_url ?? "",
          tags: character.tags,
          visibility: character.visibility,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { character?: CharacterDto; error?: string }
        | null;
      const duplicated = data?.character;

      if (!response.ok || !duplicated) {
        throw new Error(data?.error ?? "Could not duplicate the character.");
      }

      toast.success("Character duplicated.");
      router.push(`/characters/${duplicated.id}`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not duplicate the character.",
      );
    } finally {
      setDuplicating(false);
    }
  }

  async function deleteCharacter() {
    setDeleting(true);

    try {
      const response = await fetch(`/api/characters/${character.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as ApiError | null;
        throw new Error(data?.error ?? "Could not delete the character.");
      }

      toast.success("Character deleted.");
      setDeleteOpen(false);

      if (redirectAfterDelete) {
        router.replace("/characters");
        router.refresh();
        return;
      }
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete the character.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const actionClass = compact ? "text-xs" : "text-sm";

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {character.is_owner && showEdit ? (
          <Link
            href={`/characters/${character.id}/edit`}
            className={`${actionClass} text-neutral-400 transition-colors hover:text-neutral-100`}
          >
            Edit
          </Link>
        ) : null}
        <button
          type="button"
          onClick={duplicateCharacter}
          disabled={duplicating}
          className={`${actionClass} text-neutral-400 transition-colors hover:text-neutral-100 disabled:opacity-50`}
        >
          {duplicating ? "Duplicating…" : "Duplicate"}
        </button>
        {character.is_owner ? (
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className={`${actionClass} text-neutral-400 transition-colors hover:text-neutral-100`}
          >
            Delete
          </button>
        ) : null}
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Delete ${character.name}?`}
        description="This removes the character permanently. This cannot be undone."
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setDeleteOpen(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={deleteCharacter}
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
````

### `components/character-browser.tsx`

````tsx
// path: components/character-browser.tsx
"use client";

import { Search, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { CharacterCard } from "@/components/character-card";
import { Input } from "@/components/ui/input";
import type { CharacterDto } from "@/lib/characters";

export function CharacterBrowser({
  characters,
  mode,
}: {
  characters: CharacterDto[];
  mode: "discover" | "mine";
}) {
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  const tags = useMemo(
    () => Array.from(new Set(characters.flatMap((character) => character.tags))).sort(),
    [characters],
  );

  const filtered = useMemo(
    () =>
      characters.filter((character) => {
        const matchesName =
          deferredQuery.length === 0 ||
          character.name.toLowerCase().includes(deferredQuery);
        const matchesTag = activeTag === null || character.tags.includes(activeTag);
        return matchesName && matchesTag;
      }),
    [activeTag, characters, deferredQuery],
  );

  const hasFilters = query.trim().length > 0 || activeTag !== null;

  function clearFilters() {
    setQuery("");
    setActiveTag(null);
  }

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={mode === "mine" ? "Search my characters" : "Search characters"}
            aria-label="Search characters by name"
            className="pl-9 pr-9"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <p className="text-sm text-neutral-400" aria-live="polite">
          {filtered.length} of {characters.length}
        </p>
      </div>

      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by tag">
          <button
            type="button"
            onClick={() => setActiveTag(null)}
            aria-pressed={activeTag === null}
            className={
              activeTag === null
                ? "rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-950"
                : "rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-neutral-800"
            }
          >
            All
          </button>
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              aria-pressed={activeTag === tag}
              className={
                activeTag === tag
                  ? "rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-950"
                  : "rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-neutral-800"
              }
            >
              {tag}
            </button>
          ))}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-800 bg-neutral-900 px-6 py-12 text-center">
          <h2 className="font-serif text-2xl text-neutral-100">
            No characters match
          </h2>
          <p className="mt-2 text-sm text-neutral-400">
            Try a different name or clear the filters.
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl border border-neutral-700 px-4 py-2 text-sm text-neutral-100 transition-colors hover:bg-neutral-800"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((character) => (
            <CharacterCard key={character.id} character={character} />
          ))}
        </div>
      )}
    </div>
  );
}
````

### `components/character-card.tsx`

````tsx
// path: components/character-card.tsx
"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { CharacterActions } from "@/components/character-actions";
import { Avatar } from "@/components/ui/avatar";
import { Tag } from "@/components/ui/tag";
import type { CharacterDto } from "@/lib/characters";

export function CharacterCard({ character }: { character: CharacterDto }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-neutral-800 bg-neutral-900 p-4 transition-colors hover:bg-neutral-800">
      <div className="flex items-start gap-3">
        <Avatar src={character.avatar_url} name={character.name} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/characters/${character.id}`}
              className="font-serif text-lg leading-tight text-neutral-100 hover:underline"
            >
              {character.name}
            </Link>
            <span className="shrink-0 rounded-full border border-neutral-700 px-2 py-0.5 text-[11px] capitalize text-neutral-400">
              {character.visibility}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-sm leading-5 text-neutral-400">
            {character.tagline || "No tagline yet."}
          </p>
        </div>
      </div>

      {character.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {character.tags.slice(0, 3).map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
          {character.tags.length > 3 ? (
            <Tag>+{character.tags.length - 3}</Tag>
          ) : null}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-800 pt-3">
        <Link
          href={`/characters/${character.id}`}
          className="inline-flex items-center gap-1 text-sm text-neutral-400 transition-colors hover:text-neutral-100"
        >
          Open
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
        <CharacterActions character={character} compact />
      </div>
    </article>
  );
}
````

### `components/character-form.tsx`

````tsx
// path: components/character-form.tsx
"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tag } from "@/components/ui/tag";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import {
  characterInputSchema,
  toFieldErrors,
  type CharacterVisibility,
} from "@/lib/character-schema";
import type { CharacterDto } from "@/lib/characters";
import { estimateTokens } from "@/lib/roleplay";

type FormValues = {
  name: string;
  tagline: string;
  description: string;
  persona: string;
  greeting: string;
  exampleDialogue: string;
  avatarUrl: string;
  tags: string;
  visibility: CharacterVisibility;
};

function initialValues(initial?: CharacterDto): FormValues {
  return {
    name: initial?.name ?? "",
    tagline: initial?.tagline ?? "",
    description: initial?.description ?? "",
    persona: initial?.persona ?? "",
    greeting: initial?.greeting ?? "",
    exampleDialogue: initial?.example_dialogue ?? "",
    avatarUrl: initial?.avatar_url ?? "",
    tags: initial?.tags.join(", ") ?? "",
    visibility: initial?.visibility ?? "private",
  };
}

function describedBy(id: string, error?: string, hint?: string) {
  const ids: string[] = [];
  if (hint) ids.push(`${id}-hint`);
  if (error) ids.push(`${id}-error`);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

function countSentences(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const matches = trimmed.match(/[^.!?…]+[.!?…]+(?:["'”’*)]*)?/g);
  return matches ? matches.length : 1;
}

function tagPreview(value: string) {
  return Array.from(
    new Set(
      value
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ).slice(0, 8);
}

function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-neutral-200">
          {label}
          {required ? (
            <span className="ml-1 text-neutral-500" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {error ? (
          <span id={`${id}-error`} className="text-xs text-neutral-300">
            {error}
          </span>
        ) : null}
      </div>
      <div className="mt-1.5">{children}</div>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs leading-5 text-neutral-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function CharacterForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: CharacterDto;
}) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<FormValues>(() => initialValues(initial));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const personaTokens = estimateTokens(values.persona);
  const greetingSentences = countSentences(values.greeting);
  const previewTags = tagPreview(values.tags);
  const hasErrors = Object.keys(fieldErrors).length > 0;

  function updateValue<K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});

    const parsed = characterInputSchema.safeParse({
      name: values.name,
      tagline: values.tagline,
      description: values.description,
      persona: values.persona,
      greeting: values.greeting,
      example_dialogue: values.exampleDialogue,
      avatar_url: values.avatarUrl,
      tags: values.tags,
      visibility: values.visibility,
    });

    if (!parsed.success) {
      const fields = toFieldErrors(parsed.error);
      setFieldErrors(fields);
      const firstField = Object.keys(fields)[0];
      if (firstField) {
        document.getElementById(firstField)?.focus();
      }
      toast.error(firstField ? fields[firstField] : "Check the highlighted fields.");
      return;
    }

    setPending(true);

    try {
      const endpoint =
        mode === "create"
          ? "/api/characters"
          : `/api/characters/${initial?.id ?? ""}`;
      const response = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            character?: CharacterDto;
            error?: string;
            fields?: Record<string, string>;
          }
        | null;

      if (!response.ok || !data?.character) {
        if (data?.fields) {
          setFieldErrors(data.fields);
          const firstField = Object.keys(data.fields)[0];
          if (firstField) {
            document.getElementById(firstField)?.focus();
          }
        }
        toast.error(data?.error ?? "Could not save the character.");
        return;
      }

      toast.success(
        mode === "create" ? "Character created." : "Character updated.",
      );
      router.push(`/characters/${data.character.id}`);
      router.refresh();
    } catch {
      toast.error("The server did not answer. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {hasErrors ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Check the highlighted fields and try again.
        </div>
      ) : null}

      <Card className="p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">Basics</h2>
        <p className="mt-1 text-sm text-neutral-400">
          The name and description people see when they meet this character.
        </p>

        <div className="mt-5 space-y-5">
          <Field id="name" label="Name" error={fieldErrors.name} required>
            <Input
              id="name"
              value={values.name}
              onChange={(event) => updateValue("name", event.target.value)}
              maxLength={80}
              autoComplete="off"
              aria-invalid={fieldErrors.name ? true : undefined}
              aria-describedby={describedBy("name", fieldErrors.name)}
              placeholder="Mara Vale"
            />
          </Field>

          <Field
            id="tagline"
            label="Tagline"
            error={fieldErrors.tagline}
            hint="One short line. Optional."
          >
            <Input
              id="tagline"
              value={values.tagline}
              onChange={(event) => updateValue("tagline", event.target.value)}
              maxLength={120}
              aria-invalid={fieldErrors.tagline ? true : undefined}
              aria-describedby={describedBy("tagline", fieldErrors.tagline, "hint")}
              placeholder="A cartographer who maps places that do not exist."
            />
          </Field>

          <Field
            id="description"
            label="Description"
            error={fieldErrors.description}
            hint="Shown on the character page. Optional."
          >
            <Textarea
              id="description"
              value={values.description}
              onChange={(event) => updateValue("description", event.target.value)}
              maxLength={1000}
              rows={4}
              aria-invalid={fieldErrors.description ? true : undefined}
              aria-describedby={describedBy("description", fieldErrors.description, "hint")}
              placeholder="A quiet traveler with a dry sense of humor."
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">Voice</h2>
        <p className="mt-1 text-sm text-neutral-400">
          The private instructions the model follows and the first thing it says.
        </p>

        <div className="mt-5 space-y-5">
          <Field
            id="persona"
            label="Persona"
            error={fieldErrors.persona}
            required
            hint="Describe personality, background and how they speak. Keep it focused."
          >
            <Textarea
              id="persona"
              value={values.persona}
              onChange={(event) => updateValue("persona", event.target.value)}
              maxLength={4000}
              rows={8}
              aria-invalid={fieldErrors.persona ? true : undefined}
              aria-describedby={describedBy("persona", fieldErrors.persona, "hint")}
              placeholder="Mara is patient and observant. She speaks in short, precise sentences, but softens when someone is lost."
            />
            <p className="mt-1.5 text-right text-xs text-neutral-400">
              ≈ {personaTokens} tokens <span className="text-neutral-500">(chars / 4)</span>
            </p>
          </Field>

          <Field
            id="greeting"
            label="Greeting"
            error={fieldErrors.greeting}
            hint="The first message in every chat. Keep it 2-4 sentences."
          >
            <Textarea
              id="greeting"
              value={values.greeting}
              onChange={(event) => updateValue("greeting", event.target.value)}
              maxLength={1000}
              rows={5}
              aria-invalid={fieldErrors.greeting ? true : undefined}
              aria-describedby={describedBy("greeting", fieldErrors.greeting, "hint")}
              placeholder="*She looks up from the map spread across the table.* You are late. Or early, depending on which road you took."
            />
            {greetingSentences > 4 ? (
              <p className="mt-1.5 text-xs text-neutral-400">
                This greeting is {greetingSentences} sentences. 2–4 is recommended.
              </p>
            ) : null}
          </Field>

          <Field
            id="example_dialogue"
            label="Example dialogue"
            error={fieldErrors.example_dialogue}
            hint={
              <>
                Write short examples (2-4 sentences each). The AI copies their
                length and style. Use the format <code>{"{{user}}: ..."}</code> /{" "}
                <code>{"{{char}}: ..."}</code>.
              </>
            }
          >
            <Textarea
              id="example_dialogue"
              value={values.exampleDialogue}
              onChange={(event) =>
                updateValue("exampleDialogue", event.target.value)
              }
              maxLength={3000}
              rows={7}
              aria-invalid={fieldErrors.example_dialogue ? true : undefined}
              aria-describedby={describedBy("example_dialogue", fieldErrors.example_dialogue, "hint")}
              placeholder={`{{user}}: I didn't expect to see you here.\n{{char}}: *She glances up, a little surprised.* Neither did I. You're early.`}
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5 md:p-6">
        <h2 className="font-serif text-xl text-neutral-100">Presentation</h2>
        <p className="mt-1 text-sm text-neutral-400">
          Optional details for the character card.
        </p>

        <div className="mt-5 space-y-5">
          <Field
            id="avatar_url"
            label="Avatar URL"
            error={fieldErrors.avatar_url}
            hint="Paste an https:// image URL. File uploads are not available yet."
          >
            <Input
              id="avatar_url"
              type="url"
              value={values.avatarUrl}
              onChange={(event) => updateValue("avatarUrl", event.target.value)}
              aria-invalid={fieldErrors.avatar_url ? true : undefined}
              aria-describedby={describedBy("avatar_url", fieldErrors.avatar_url, "hint")}
              placeholder="https://example.com/mara.jpg"
            />
          </Field>

          <Field
            id="tags"
            label="Tags"
            error={fieldErrors.tags}
            hint="Comma separated, up to 8. Tags are saved lowercase."
          >
            <Input
              id="tags"
              value={values.tags}
              onChange={(event) => updateValue("tags", event.target.value)}
              aria-invalid={fieldErrors.tags ? true : undefined}
              aria-describedby={describedBy("tags", fieldErrors.tags, "hint")}
              placeholder="mystery, slow burn, traveler"
            />
            {previewTags.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {previewTags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
            ) : null}
          </Field>

          <Field
            id="visibility"
            label="Visibility"
            error={fieldErrors.visibility}
            hint="Public characters appear in Discover. Private ones only appear in My Characters."
          >
            <select
              id="visibility"
              value={values.visibility}
              onChange={(event) =>
                updateValue(
                  "visibility",
                  event.target.value as CharacterVisibility,
                )
              }
              aria-invalid={fieldErrors.visibility ? true : undefined}
              aria-describedby={describedBy("visibility", fieldErrors.visibility, "hint")}
              className="h-11 w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3 text-sm text-neutral-100"
            >
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </Field>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <ButtonLink
          href={initial ? `/characters/${initial.id}` : "/characters"}
          variant="secondary"
        >
          Cancel
        </ButtonLink>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Saving
            </>
          ) : mode === "create" ? (
            "Create character"
          ) : (
            "Save changes"
          )}
        </Button>
      </div>

      <p className="text-right text-xs text-neutral-500">
        <Link href="/characters" className="hover:text-neutral-300">
          Back to My Characters
        </Link>
      </p>
    </form>
  );
}
````

### `components/coming-soon.tsx`

````tsx
// path: components/coming-soon.tsx
import type { ReactNode } from "react";

import { ButtonLink } from "@/components/ui/button";

export function ComingSoon({
  title,
  description,
  note,
  children,
}: {
  title: string;
  description: string;
  note: string;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-xl py-6 md:py-16">
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-6 md:p-8">
        <p className="text-sm font-medium text-neutral-400">Still being built</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight text-neutral-100 md:text-4xl">
          {title}
        </h1>
        <p className="mt-3 leading-7 text-neutral-400">{description}</p>
        <p className="mt-5 border-t border-neutral-800 pt-5 text-sm leading-6 text-neutral-400">
          {note}
        </p>
        {children}
        <div className="mt-7">
          <ButtonLink href="/" variant="secondary">
            Back to the greenroom
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
````

### `components/empty-state.tsx`

````tsx
// path: components/empty-state.tsx
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-800 bg-neutral-900 px-6 py-12 text-center md:py-16">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-800 text-neutral-300">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-serif text-2xl text-neutral-100">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-400">
        {description}
      </p>
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}
````

### `components/logout-button.tsx`

````tsx
// path: components/logout-button.tsx
"use client";

import { Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LogoutButton({
  variant = "full",
}: {
  variant?: "full" | "icon";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("Sign out failed");
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Could not sign out. Try again.");
      setBusy(false);
    }
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={signOut}
        disabled={busy}
        aria-label="Sign out"
        title={error ?? "Sign out"}
        className="grid size-11 place-items-center rounded-xl border border-neutral-800 text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100 disabled:opacity-50"
      >
        {busy ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="size-4" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={signOut}
        disabled={busy}
        className={cn(buttonStyles({ variant: "secondary" }), "w-full")}
      >
        {busy ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="size-4" aria-hidden="true" />
        )}
        {busy ? "Signing out" : "Sign out"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-neutral-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
````

### `components/nav.tsx`

````tsx
// path: components/nav.tsx
"use client";

import {
  Home,
  Plus,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Brand, BrandMark } from "@/components/brand";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/create", label: "Create", icon: Plus },
  { href: "/characters", label: "My Characters", icon: Users },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function DesktopRail() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col items-center border-r border-neutral-800 bg-neutral-900 py-5 md:flex">
      <Link href="/" aria-label="Greenroom, home" className="rounded-xl">
        <BrandMark />
      </Link>

      <nav aria-label="Main" className="mt-8 flex flex-1 flex-col gap-1.5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={cn(
                "grid size-11 place-items-center rounded-xl text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100",
                active && "bg-neutral-800 text-neutral-100",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col items-center gap-2">
        <ThemeToggle />
        <LogoutButton variant="icon" />
      </div>
    </aside>
  );
}

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4 md:hidden">
      <Brand />
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <LogoutButton variant="icon" />
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-800 bg-neutral-950 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-3">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 pt-2 text-[11px] font-medium text-neutral-400 transition-colors hover:text-neutral-100",
                  active && "text-neutral-100",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
````

### `components/theme-toggle.tsx`

````tsx
// path: components/theme-toggle.tsx
"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Theme = "dark" | "light";

const STORAGE_KEY = "greenroom-theme";

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const isLight = document.documentElement.classList.contains("light");
    setTheme(isLight ? "light" : "dark");
  }, []);

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.style.colorScheme = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable in private browsing. The session still works.
    }
    setTheme(next);
  }

  const nextLabel = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextLabel} theme`}
      title={`Switch to ${nextLabel} theme`}
      className={cn(
        "grid size-11 place-items-center rounded-xl border border-neutral-800 text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100",
        className,
      )}
    >
      {theme === "dark" ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}
````

### `components/ui/avatar.tsx`

````tsx
// path: components/ui/avatar.tsx
"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: "size-10 text-base",
  md: "size-12 text-lg",
  lg: "size-24 text-3xl",
};

export function Avatar({
  src,
  name,
  size = "md",
  className,
}: {
  src?: string | null;
  name: string;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-neutral-800 font-serif text-neutral-200",
        sizeClasses[size],
        className,
      )}
      aria-hidden="true"
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span>{initial}</span>
      )}
    </span>
  );
}
````

### `components/ui/button.tsx`

````tsx
// path: components/ui/button.tsx
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "quiet";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-neutral-100 text-neutral-950 hover:bg-neutral-200",
  secondary:
    "border border-neutral-700 bg-transparent text-neutral-100 hover:bg-neutral-800",
  quiet: "text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100",
};

export function buttonStyles({
  variant = "primary",
  className,
}: {
  variant?: ButtonVariant;
  className?: string;
} = {}) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50",
    variantClasses[variant],
    className,
  );
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
};

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return (
    <button className={buttonStyles({ variant, className })} {...props} />
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  children: ReactNode;
};

export function ButtonLink({
  variant = "primary",
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonStyles({ variant, className })} {...props}>
      {children}
    </Link>
  );
}
````

### `components/ui/card.tsx`

````tsx
// path: components/ui/card.tsx
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-neutral-800 bg-neutral-900",
        className,
      )}
      {...props}
    />
  );
}
````

### `components/ui/input.tsx`

````tsx
// path: components/ui/input.tsx
import { forwardRef, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const Input = forwardRef<HTMLInputElement, ComponentProps<"input">>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          "h-11 w-full rounded-xl border border-neutral-800 bg-neutral-900 px-3 text-sm text-neutral-100 placeholder:text-neutral-500 aria-invalid:border-neutral-400",
          className,
        )}
        {...props}
      />
    );
  },
);
````

### `components/ui/modal.tsx`

````tsx
// path: components/ui/modal.tsx
"use client";

import { X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      return;
    }

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const node = dialogRef.current;
    const focusables = node?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    (focusables?.[0] ?? node)?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab" || !node) {
        return;
      }

      const items = Array.from(
        node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((item) => !item.hasAttribute("disabled"));

      if (items.length === 0) {
        event.preventDefault();
        node.focus();
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          "relative w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-5",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="font-serif text-xl text-neutral-100">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-2 text-sm leading-6 text-neutral-400">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="grid size-9 shrink-0 place-items-center rounded-xl text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        {children ? <div className="mt-5">{children}</div> : null}
      </div>
    </div>
  );
}
````

### `components/ui/skeleton.tsx`

````tsx
// path: components/ui/skeleton.tsx
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-neutral-800", className)}
      {...props}
    />
  );
}
````

### `components/ui/tag.tsx`

````tsx
// path: components/ui/tag.tsx
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Tag({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-neutral-800 px-2.5 py-1 text-xs text-neutral-300",
        className,
      )}
      {...props}
    />
  );
}
````

### `components/ui/textarea.tsx`

````tsx
// path: components/ui/textarea.tsx
import { forwardRef, type ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  ComponentProps<"textarea">
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "min-h-28 w-full resize-y rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2.5 text-sm leading-6 text-neutral-100 placeholder:text-neutral-500 aria-invalid:border-neutral-400",
        className,
      )}
      {...props}
    />
  );
});
````

### `components/ui/toast.tsx`

````tsx
// path: components/ui/toast.tsx
"use client";

import { AlertCircle, Check, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToastKind = "success" | "error";

type ToastItem = {
  id: number;
  kind: ToastKind;
  message: string;
};

type ToastApi = {
  success: (message: string) => void;
  error: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (kind: ToastKind, message: string) => {
      const id = nextId.current + 1;
      nextId.current = id;
      setToasts((current) => [...current, { id, kind, message }]);
      window.setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => push("success", message),
      error: (message) => push("error", message),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-6 md:justify-end">
        <div className="flex w-full max-w-sm flex-col gap-2">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role={toast.kind === "error" ? "alert" : "status"}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-3 text-sm text-neutral-100"
            >
              {toast.kind === "error" ? (
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0 text-neutral-300"
                  aria-hidden="true"
                />
              ) : (
                <Check
                  className="mt-0.5 size-4 shrink-0 text-neutral-300"
                  aria-hidden="true"
                />
              )}
              <p className="min-w-0 flex-1 leading-5">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="grid size-6 shrink-0 place-items-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return context;
}
````

### `drizzle/0001_happy_lockheed.sql`

````sql
// path: drizzle/0001_happy_lockheed.sql
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"display_name" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
````

### `drizzle/meta/_journal.json`

````json
// path: drizzle/meta/_journal.json
{
  "version": "7",
  "dialect": "postgresql",
  "entries": [
    {
      "idx": 0,
      "version": "7",
      "when": 1796701489183,
      "tag": "0000_cuddly_killer_shrike",
      "breakpoints": true
    },
    {
      "idx": 1,
      "version": "7",
      "when": 1796707188930,
      "tag": "0001_happy_lockheed",
      "breakpoints": true
    }
  ]
}
````

### `lib/auth.ts`

````ts
// path: lib/auth.ts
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
 * M3 replaces the DEV_USER_ID fallback with the profile read from the signed
 * session cookie. No other data-access code should need to change.
 */
export async function getCurrentUserId(): Promise<string> {
  const userId = userIdSchema.parse(
    process.env.DEV_USER_ID?.trim() || LOCAL_USER_ID,
  );

  await db.insert(users).values({ id: userId }).onConflictDoNothing();

  return userId;
}
````

### `lib/character-schema.ts`

````ts
// path: lib/character-schema.ts
import { z } from "zod";

const emptyStringToUndefined = (value: unknown) => {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
};

const optionalHttpUrl = z.preprocess(
  emptyStringToUndefined,
  z
    .string()
    .trim()
    .url("Enter a valid URL.")
    .refine(
      (value) => /^https?:\/\//i.test(value),
      "Use an http:// or https:// URL.",
    )
    .optional(),
);

function normalizeTags(value: unknown) {
  const raw =
    typeof value === "string" ? value.split(",") : Array.isArray(value) ? value : value;

  if (!Array.isArray(raw)) {
    return raw;
  }

  const cleaned = raw
    .filter((tag): tag is string => typeof tag === "string")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set(cleaned));
}

const tagsSchema = z.preprocess(
  normalizeTags,
  z
    .array(
      z
        .string()
        .max(24, "Each tag must be 24 characters or fewer."),
    )
    .max(8, "Use up to 8 tags."),
);

export const characterInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(80, "Name must be 80 characters or fewer."),
  tagline: z
    .string()
    .trim()
    .max(120, "Tagline must be 120 characters or fewer.")
    .default(""),
  description: z
    .string()
    .trim()
    .max(1000, "Description must be 1000 characters or fewer.")
    .default(""),
  persona: z
    .string()
    .trim()
    .min(1, "Persona is required.")
    .max(4000, "Persona must be 4000 characters or fewer."),
  greeting: z
    .string()
    .trim()
    .max(1000, "Greeting must be 1000 characters or fewer.")
    .default(""),
  example_dialogue: z
    .string()
    .trim()
    .max(3000, "Example dialogue must be 3000 characters or fewer.")
    .default(""),
  avatar_url: optionalHttpUrl,
  tags: tagsSchema.default([]),
  visibility: z.enum(["private", "public"]).default("private"),
});

export type CharacterInput = z.infer<typeof characterInputSchema>;
export type CharacterVisibility = CharacterInput["visibility"];

const uuidSchema = z.string().uuid();

export function isUuid(value: string) {
  return uuidSchema.safeParse(value).success;
}

export function toFieldErrors(error: z.ZodError) {
  const fields: Record<string, string> = {};

  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fields[key]) {
      fields[key] = issue.message;
    }
  }

  return fields;
}
````

### `lib/characters-data.ts`

````ts
// path: lib/characters-data.ts
import "server-only";

import { and, desc, eq, or } from "drizzle-orm";

import { toCharacterDto, type CharacterDto } from "@/lib/characters";
import { db } from "@/lib/db";
import { characters } from "@/lib/db/schema";

export async function listVisibleCharacters(
  userId: string,
): Promise<CharacterDto[]> {
  const rows = await db
    .select()
    .from(characters)
    .where(
      or(eq(characters.visibility, "public"), eq(characters.userId, userId)),
    )
    .orderBy(desc(characters.updatedAt));

  return rows.map((row) => toCharacterDto(row, userId));
}

export async function listOwnedCharacters(
  userId: string,
): Promise<CharacterDto[]> {
  const rows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, userId))
    .orderBy(desc(characters.updatedAt));

  return rows.map((row) => toCharacterDto(row, userId));
}

export async function getVisibleCharacter(
  id: string,
  userId: string,
): Promise<CharacterDto | null> {
  const [row] = await db
    .select()
    .from(characters)
    .where(
      and(
        eq(characters.id, id),
        or(eq(characters.visibility, "public"), eq(characters.userId, userId)),
      ),
    )
    .limit(1);

  return row ? toCharacterDto(row, userId) : null;
}

export async function getOwnedCharacter(
  id: string,
  userId: string,
): Promise<CharacterDto | null> {
  const [row] = await db
    .select()
    .from(characters)
    .where(and(eq(characters.id, id), eq(characters.userId, userId)))
    .limit(1);

  return row ? toCharacterDto(row, userId) : null;
}
````

### `lib/characters.ts`

````ts
// path: lib/characters.ts
import type {
  CharacterInput,
  CharacterVisibility,
} from "@/lib/character-schema";

export type CharacterDto = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  persona: string;
  greeting: string;
  example_dialogue: string;
  avatar_url: string | null;
  tags: string[];
  visibility: CharacterVisibility;
  created_at: string;
  updated_at: string;
  is_owner: boolean;
};

export type CharacterRow = {
  id: string;
  userId: string;
  name: string;
  tagline: string;
  description: string;
  persona: string;
  greeting: string;
  exampleDialogue: string;
  avatarUrl: string | null;
  tags: string[];
  visibility: CharacterVisibility;
  createdAt: Date;
  updatedAt: Date;
};

export function toCharacterDto(
  row: CharacterRow,
  currentUserId: string,
): CharacterDto {
  return {
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    persona: row.persona,
    greeting: row.greeting,
    example_dialogue: row.exampleDialogue,
    avatar_url: row.avatarUrl,
    tags: row.tags,
    visibility: row.visibility,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    is_owner: row.userId === currentUserId,
  };
}

export function characterInputToDb(input: CharacterInput) {
  return {
    name: input.name,
    tagline: input.tagline,
    description: input.description,
    persona: input.persona,
    greeting: input.greeting,
    exampleDialogue: input.example_dialogue,
    avatarUrl: input.avatar_url ?? null,
    tags: input.tags,
    visibility: input.visibility,
  };
}

export function duplicateCharacterName(name: string) {
  const suffix = " (copy)";
  return `${name.slice(0, 80 - suffix.length).trimEnd()}${suffix}`;
}
````

### `lib/db/schema.ts`

````ts
// path: lib/db/schema.ts
import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const characterVisibility = pgEnum("character_visibility", [
  "private",
  "public",
]);

export const messageRole = pgEnum("message_role", ["user", "assistant"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  displayName: text("display_name").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const characters = pgTable("characters", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  persona: text("persona").notNull().default(""),
  greeting: text("greeting").notNull().default(""),
  exampleDialogue: text("example_dialogue").notNull().default(""),
  avatarUrl: text("avatar_url"),
  tags: text("tags")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  visibility: characterVisibility("visibility").notNull().default("private"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const chats = pgTable(
  "chats",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    characterId: uuid("character_id")
      .notNull()
      .references(() => characters.id, { onDelete: "cascade" }),
    title: text("title").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("chats_user_updated_idx").on(table.userId, table.updatedAt),
    index("chats_character_idx").on(table.characterId),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    chatId: uuid("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    role: messageRole("role").notNull(),
    content: text("content").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => messages.id, {
      onDelete: "set null",
    }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("messages_chat_created_idx").on(table.chatId, table.createdAt),
    index("messages_parent_idx").on(table.parentId),
  ],
);

export const userSettings = pgTable("user_settings", {
  userId: uuid("user_id").primaryKey(),
  displayName: text("display_name").notNull().default(""),
  userPersona: text("user_persona").notNull().default(""),
  temperature: real("temperature").notNull().default(0.9),
  maxTokens: integer("max_tokens").notNull().default(512),
});
````

### `lib/roleplay.test.ts`

````ts
// path: lib/roleplay.test.ts
import { describe, expect, it } from "vitest";

import { trimToCompleteSentence } from "./roleplay";

describe("trimToCompleteSentence", () => {
  it("returns complete text unchanged", () => {
    expect(trimToCompleteSentence("She waves.")).toBe("She waves.");
  });

  it("removes a fragment cut off mid-sentence", () => {
    expect(trimToCompleteSentence("She waves. She turns to lea")).toBe(
      "She waves.",
    );
  });

  it("keeps a finished trailing italics action", () => {
    expect(trimToCompleteSentence("She waves. *She smiles.*")).toBe(
      "She waves. *She smiles.*",
    );
  });

  it("removes an unfinished trailing italics action", () => {
    expect(trimToCompleteSentence("She waves. *She smi")).toBe("She waves.");
  });

  it("handles an ellipsis cut before the next sentence", () => {
    expect(trimToCompleteSentence("I don't know… maybe we shou")).toBe(
      "I don't know…",
    );
    expect(trimToCompleteSentence("I don't know... maybe we shou")).toBe(
      "I don't know...",
    );
  });

  it("keeps a closing quote after the sentence end", () => {
    expect(
      trimToCompleteSentence('She said, "Hello." Then she lef'),
    ).toBe('She said, "Hello."');
  });

  it("returns text with no sentence punctuation unchanged", () => {
    expect(trimToCompleteSentence("just a fragment")).toBe("just a fragment");
  });

  it("returns an empty string unchanged", () => {
    expect(trimToCompleteSentence("")).toBe("");
  });

  it("does not treat a decimal point as a sentence end", () => {
    expect(trimToCompleteSentence("It costs 3.5 apples")).toBe(
      "It costs 3.5 apples",
    );
    expect(trimToCompleteSentence("It costs 3.5 dollars. Then")).toBe(
      "It costs 3.5 dollars.",
    );
  });

  it("handles multiple complete sentences", () => {
    expect(trimToCompleteSentence("First. Second! Third?")).toBe(
      "First. Second! Third?",
    );
  });

  it("keeps trailing whitespace when the text is already complete", () => {
    expect(trimToCompleteSentence("Hello.   ")).toBe("Hello.   ");
  });
});
````

### `lib/roleplay.ts`

````ts
// path: lib/roleplay.ts
export const REPLY_MAX_TOKENS = 200;

export function buildStopSequences(userName: string): string[] {
  return [`\n${userName}:`, "\nUser:", "<|im_end|>"];
}

export function ROLEPLAY_RULES(charName: string, userName: string): string {
  return `You are ${charName}, in a one-on-one roleplay chat with ${userName}.
Rules:
- Stay in character at all times. Never mention being an AI or a language model.
- Reply in 2 to 4 short sentences. Never write more than 4 sentences.
- Write actions in *italics* and spoken words in plain text.
- Never speak, act, or decide for ${userName}. Only write ${charName}'s part.
- Do not write the other person's reply or start a new line with a name label.
- React to what ${userName} just said, then move the scene forward a little.
- Do not summarize, narrate for several turns, or add a moral or conclusion.`;
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

const CLOSING_CHARACTERS = new Set(["*", '"', "”", "’", "'", ")"]);

function consumeClosingCharacters(text: string, start: number) {
  let index = start;
  while (index < text.length && CLOSING_CHARACTERS.has(text[index])) {
    index += 1;
  }
  return index;
}

/**
 * Removes a trailing incomplete fragment left by a max-token cut.
 *
 * Only punctuation that ends a sentence counts. Decimal points such as the
 * dot in "3.5" are ignored, and a run of dots is treated as one ellipsis.
 */
export function trimToCompleteSentence(text: string): string {
  if (text.length === 0) {
    return text;
  }

  let lastSentenceEnd = -1;
  let index = 0;

  while (index < text.length) {
    const character = text[index];

    if (character === "!" || character === "?" || character === "…") {
      lastSentenceEnd = consumeClosingCharacters(text, index + 1);
      index += 1;
      continue;
    }

    if (character === ".") {
      const previous = text[index - 1];
      const next = text[index + 1];

      if (next === ".") {
        let end = index;
        while (text[end + 1] === ".") {
          end += 1;
        }
        lastSentenceEnd = consumeClosingCharacters(text, end + 1);
        index = end + 1;
        continue;
      }

      if (
        previous !== undefined &&
        next !== undefined &&
        /\d/.test(previous) &&
        /\d/.test(next)
      ) {
        index += 1;
        continue;
      }

      lastSentenceEnd = consumeClosingCharacters(text, index + 1);
      index += 1;
      continue;
    }

    index += 1;
  }

  if (lastSentenceEnd === -1) {
    return text;
  }

  if (text.slice(lastSentenceEnd).trim().length === 0) {
    return text;
  }

  return text.slice(0, lastSentenceEnd).trimEnd();
}
````

### `lib/session-token.ts`

````ts
// path: lib/session-token.ts
export const SESSION_COOKIE = "greenroom_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

type SessionPayload = {
  uid: string;
  exp: number;
};

export type Session = {
  userId: string;
  expiresAt: number;
};

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(base64 + padding);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function getSigningKey() {
  const password = process.env.APP_PASSWORD;
  if (!password) {
    throw new Error("APP_PASSWORD is not set");
  }
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function sign(value: string) {
  const signature = await crypto.subtle.sign(
    "HMAC",
    await getSigningKey(),
    encoder.encode(value),
  );
  return toBase64Url(new Uint8Array(signature));
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) {
    return false;
  }
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

export async function createSessionToken(userId: string) {
  const payload: SessionPayload = {
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  return `${encoded}.${await sign(encoded)}`;
}

export async function verifySessionToken(token: string): Promise<Session | null> {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) {
    return null;
  }

  try {
    const expected = await sign(encoded);
    if (!constantTimeEqual(signature, expected)) {
      return null;
    }

    const payload = JSON.parse(
      decoder.decode(fromBase64Url(encoded)),
    ) as Partial<SessionPayload>;

    if (typeof payload.uid !== "string" || typeof payload.exp !== "number") {
      return null;
    }
    if (payload.exp * 1000 <= Date.now()) {
      return null;
    }

    return { userId: payload.uid, expiresAt: payload.exp * 1000 };
  } catch {
    return null;
  }
}
````

### `lib/session.ts`

````ts
// path: lib/session.ts
import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  SESSION_COOKIE,
  verifySessionToken,
  type Session,
} from "@/lib/session-token";

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return token ? verifySessionToken(token) : null;
}

export async function requireSession() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}
````

### `middleware.ts`

````ts
// path: middleware.ts
import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

const PUBLIC_PATHS = ["/login", "/api/auth/login", "/api/auth/logout"];

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some(
    (publicPath) =>
      pathname === publicPath || pathname.startsWith(`${publicPath}/`),
  );
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session && !isPublicPath(pathname)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (session && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|icon.svg|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
````

### `package.json`

````json
// path: package.json
{
  "name": "greenroom",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio"
  },
  "dependencies": {
    "@fontsource-variable/dm-sans": "^5.2.6",
    "@fontsource-variable/fraunces": "^5.2.6",
    "clsx": "^2.1.1",
    "drizzle-orm": "^0.44.5",
    "lucide-react": "^0.468.0",
    "next": "^15.5.6",
    "postgres": "^3.4.7",
    "react": "^19.1.1",
    "react-dom": "^19.1.1",
    "server-only": "^0.0.1",
    "tailwind-merge": "^2.6.0",
    "zod": "^3.25.76"
  },
  "devDependencies": {
    "@types/node": "^22.15.0",
    "@types/react": "^19.1.0",
    "@types/react-dom": "^19.1.0",
    "autoprefixer": "^10.4.21",
    "dotenv": "^16.5.0",
    "drizzle-kit": "^0.31.4",
    "postcss": "^8.5.6",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.9.2",
    "vitest": "^5.1.2"
  }
}
````

### `README.md`

````md
// path: README.md
# Greenroom

A character chat app with a neutral, editorial shell. You write characters, give
them a persona, and talk to them. The model runs on hardware you control and is
reached through an OpenAI-compatible endpoint.

This repository is being built in milestones. **Milestone 2 is complete:**
characters can be created, edited, duplicated, searched, filtered, and deleted.
Chat, profile login, swipes, import/export, and rate limiting arrive later.

## What works right now

- Next.js App Router, TypeScript strict mode, Tailwind CSS
- Neutral black-and-white UI with a working light mode, persisted in
  `localStorage`
- Desktop icon rail and mobile bottom tab bar: Home, Create, My Characters
- `/` Discover: public characters plus the current user's characters
- `/characters` My Characters: only the current user's characters
- `/create` character form with shared client/API validation
- `/characters/[id]` detail page with avatar, tagline, description, tags, and a
  disabled Chat button for the next milestone
- `/characters/[id]/edit` edit form, reusing the create form
- Duplicate character, delete with a custom confirmation modal, search by name,
  and tag filtering
- Live persona token estimate (`chars / 4`), greeting length warning, and field
  hints/placeholders
- Toast notifications, skeleton loaders, and empty states with calls to action
- Password gate with a signed, httpOnly session cookie verified in middleware
- Postgres schema and migrations for `users`, `characters`, `chats`,
  `messages`, and `user_settings`
- Roleplay helpers and Vitest tests for response trimming

## Requirements

- Node.js 20 or newer
- A Postgres database (Neon is the intended host)
- An OpenAI-compatible local model server, such as OpenVINO or KoboldCpp

## Local development

```bash
npm install
cp .env.example .env.local
# Fill DATABASE_URL, APP_PASSWORD, and optionally DEV_USER_ID in .env.local
npm run db:migrate
npm run dev
```

Open http://localhost:3000. The first request redirects to `/login`. Enter the
value you put in `APP_PASSWORD`.

Run the migrations whenever the schema changes. Both migrations are committed
under `drizzle/`:

- `0000_cuddly_killer_shrike.sql` — characters, chats, messages, settings
- `0001_happy_lockheed.sql` — users

Run `npm run db:generate` only after changing `lib/db/schema.ts`.

### Bun

Bun works for local development too:

```bash
bun install
bun run db:migrate
bun run dev -- --port 4173
```

## Tests

```bash
npm run test
```

Vitest covers `trimToCompleteSentence` in `lib/roleplay.test.ts`, including
complete text, mid-sentence cuts, italics, ellipses, quotes, empty input, and
decimal numbers.

## Deployment to Vercel

1. Push the repository to GitHub.
2. Create a Neon project and copy both connection strings.
3. Run the migration against Neon's **direct** URL:
   ```bash
   DATABASE_URL="postgresql://...no-pooler.../neondb?sslmode=require" npm run db:migrate
   ```
4. Import the repo at https://vercel.com/new. The Next.js preset is detected
   automatically.
5. Add the environment variables below in **Project → Settings → Environment
   Variables**. Use the Neon **pooled** URL for `DATABASE_URL`.
6. Deploy.
7. Add your domain under **Settings → Domains**.

Environment variable changes require a new deployment.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. Use the **pooled** Neon URL on Vercel |
| `APP_PASSWORD` | Unlocks the app and signs the session cookie |
| `DEV_USER_ID` | Optional UUID for the M2 local user. Defaults to a fixed UUID |
| `LLM_BASE_URL` | OpenAI-compatible base URL including `/v1` |
| `LLM_API_KEY` | The local server's API key |
| `LLM_MODEL` | Model name sent to `/chat/completions` |
| `CONTEXT_BUDGET` | Prompt token budget, default `6000` |

The LLM variables are not used by the current character pages yet. They are
ready for the chat milestone.

### Local model through a tunnel

Vercel cannot reach `localhost` or a private LAN address. Expose the local
OpenAI-compatible server through Cloudflare Tunnel or Tailscale Funnel:

```bash
cloudflared tunnel --url http://127.0.0.1:YOUR_PORT
```

Or with a named tunnel, point the ingress service at
`http://127.0.0.1:YOUR_PORT`. Then set:

```env
LLM_BASE_URL=https://ai.example.com/v1
LLM_API_KEY=your-api-key
LLM_MODEL=your-model-name
```

Keep the `/v1` suffix. The API key is sent as a Bearer token by the server-side
route handler. Vercel must use HTTPS for the public tunnel URL.

## Auth and user identity

There is no account system. The login is still the single shared password from
milestone 1. The data layer is prepared for profile-only login in milestone 3.

Every server page and route handler calls `getCurrentUserId()` in `lib/auth.ts`.
For now it returns `DEV_USER_ID` or a fixed fallback UUID and ensures a matching
row exists in `users`.

The contract is enforced everywhere:

- **My reads:** `WHERE user_id = :userId`
- **Owned writes:** `WHERE id = :id AND user_id = :userId`, returning 404 when
  no row matches
- **Public reads:** `WHERE visibility = 'public' OR user_id = :userId`
- A user id is **never** accepted from the request body, query string, headers,
  or form.

In milestone 3, only `getCurrentUserId()` and the login page need to change.

## Character API

| Route | Method | Enforcement |
| --- | --- | --- |
| `/api/characters` | `GET` | Calls `getCurrentUserId()`. Returns `public OR mine`; `?mine=1` returns mine only. Optional `?q=` name search and `?tag=` filter. |
| `/api/characters` | `POST` | Calls `getCurrentUserId()`. Inserts with that id; body `user_id` is stripped by validation. |
| `/api/characters/[id]` | `GET` | Calls `getCurrentUserId()`. Returns `public OR mine`; 404 for private characters owned by someone else. |
| `/api/characters/[id]` | `PUT` | Calls `getCurrentUserId()`. Updates only `WHERE id = :id AND user_id = :userId`; 404 if no row. |
| `/api/characters/[id]` | `DELETE` | Calls `getCurrentUserId()`. Deletes only `WHERE id = :id AND user_id = :userId`; 404 if no row. |

Validation is shared by the form and API through
`lib/character-schema.ts`. Invalid input returns:

```json
{ "error": "Some fields need attention.", "fields": { "name": "Name is required." } }
```

with HTTP `400`.

## Database notes

- `users` was added in milestone 2. `getCurrentUserId()` inserts the row with
  `ON CONFLICT DO NOTHING`.
- `characters` carries the persona, greeting, example dialogue, tags, avatar
  URL, visibility, and timestamps.
- `messages.parent_id` points at another message, and `is_active` marks the
  currently selected swipe. Both are in place for regenerate support.
- `messages` also carries `user_id`. The column list in the original brief does
  not show it, but the "user_id on all tables" rule wins.
- Per-chat generation settings are not stored yet. `user_settings` holds the
  user defaults; the per-chat drawer arrives in milestone 4.
- The migrations use `gen_random_uuid()`, available on Postgres 13 and newer,
  including Neon.

## Design notes

- **Palette:** neutral only. Page `neutral-950`, cards/sidebar/inputs
  `neutral-900`, borders `neutral-800`, muted text `neutral-400`, text
  `neutral-100`. The neutral palette is mapped to CSS variables so light mode
  inverts cleanly without changing component classes.
- **Shape:** `rounded-2xl` for cards and panels, `rounded-xl` for controls,
  rounded-full avatars and tags.
- **Motion:** hover and focus transitions only, plus loading skeletons. No
  entrance animations. `prefers-reduced-motion` is respected.
- **No decoration:** no gradients, shadows, blur, glass, glow, or color accents.
- **Type:** Fraunces for names and page titles, DM Sans for UI text. Both are
  self-hosted through Fontsource.
- **Icons:** Lucide glyphs chosen for literal meaning.
- **Mobile:** three-item bottom tab bar, 44px+ tap targets, safe-area padding,
  no horizontal scroll at 360px.

## Project layout

```text
app/
  (app)/                authenticated shell
    page.tsx            Discover
    characters/         My Characters, detail, edit
    create/             character form
    chats/              placeholder for milestone 3
    settings/           placeholder for milestone 4
  api/
    auth/               login and logout
    characters/         character CRUD
  login/                password gate
  globals.css           theme tokens and base styles
components/
  character-*.tsx       card, browser, form, actions
  ui/                   Button, Input, Textarea, Card, Modal, Toast, Skeleton,
                        Tag, Avatar
  nav.tsx               desktop rail and mobile tab bar
lib/
  auth.ts               getCurrentUserId and user-row guarantee
  session-token.ts      edge-safe cookie signing and verification
  session.ts            server-side session helpers
  character-schema.ts   shared Zod validation
  characters.ts         DTO mapping and pure helpers
  characters-data.ts    server-only character queries
  roleplay.ts           prompt rules, stop sequences, token estimate, trimmer
  db/schema.ts          Drizzle schema
  db/index.ts           Postgres client
drizzle/                committed SQL migrations and journal
middleware.ts           redirects unauthenticated requests
```

## Manual test checklist

1. Visit `/` in a private window. You land on `/login?next=%2F`.
2. Enter the wrong password; the form stays put and shows an alert. Enter the
   correct `APP_PASSWORD`; you land on `/`.
3. Create a character with only a name and persona. It appears in `/characters`
   and in `/` if public.
4. Submit an invalid name, missing persona, bad avatar URL, or nine tags. Field
   errors appear and the typed values remain.
5. Edit the character, save, and confirm the detail page reflects the changes.
6. Duplicate the character. The copy is created and opens on its detail page.
7. Delete a character. The custom modal appears; cancel leaves it in place and
   confirm removes it.
8. Search by name and filter by tag. Clear the filters.
9. Open `/characters/[id]` for a private character owned by another user; it
   returns 404. Public characters are readable.
10. Check `/characters` shows only your characters, while `/` shows public plus
    yours.
11. Resize to 360px. The bottom tab bar has three items, tap targets are at
    least 44px, and there is no horizontal scroll.
12. Tab through the shell and the form. Focus is visible and neutral.
13. Toggle the theme. The neutral palette inverts and the choice persists.
14. Run `npm run test`, `npx tsc --noEmit`, and `npm run build`.
15. Run `grep -ri "gradient" app components` and confirm it returns nothing.

## Not in this milestone

- Chat, streaming, prompt assembly, truncation, and stop sequence wiring
- Password-profile login and the users/profile flow
- Regenerate, swipes, continue, stop, and the history sidebar
- Settings drawer, `/api/health`, and chat rate limiting
- Character Card import/export and avatar file upload
- Seed data, Playwright smoke test, and the full deploy checklist

Each of these is called out in a placeholder page or in the README rather than
faked.
````

### `tailwind.config.ts`

````ts
// path: tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        neutral: {
          50: "rgb(var(--neutral-50) / <alpha-value>)",
          100: "rgb(var(--neutral-100) / <alpha-value>)",
          200: "rgb(var(--neutral-200) / <alpha-value>)",
          300: "rgb(var(--neutral-300) / <alpha-value>)",
          400: "rgb(var(--neutral-400) / <alpha-value>)",
          500: "rgb(var(--neutral-500) / <alpha-value>)",
          600: "rgb(var(--neutral-600) / <alpha-value>)",
          700: "rgb(var(--neutral-700) / <alpha-value>)",
          800: "rgb(var(--neutral-800) / <alpha-value>)",
          900: "rgb(var(--neutral-900) / <alpha-value>)",
          950: "rgb(var(--neutral-950) / <alpha-value>)",
        },
        bg: "rgb(var(--bg) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        "surface-2": "rgb(var(--surface-2) / <alpha-value>)",
        border: "rgb(var(--border) / <alpha-value>)",
        fg: "rgb(var(--fg) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        ring: "rgb(var(--ring) / <alpha-value>)",
      },
      borderColor: {
        DEFAULT: "rgb(var(--border) / <alpha-value>)",
      },
      fontFamily: {
        sans: [
          "DM Sans Variable",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
        serif: [
          "Fraunces Variable",
          "Iowan Old Style",
          "Palatino Linotype",
          "Georgia",
          "serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
````

## Commands

```bash
npm install
npm run db:migrate
npm run test
npx tsc --noEmit
npm run build
grep -ri "gradient" app components
```

## Manual test checklist

1. Sign in with `APP_PASSWORD`.
2. Create a public character from `/create`.
3. Confirm it appears on `/` and `/characters`.
4. Open the detail page and confirm the disabled Chat tooltip.
5. Edit it, save, and confirm the detail page updates.
6. Duplicate it and confirm the copy opens.
7. Delete it through the custom modal; cancel, then confirm.
8. Search by name and filter by tag; clear both.
9. Submit invalid input and confirm values survive, with field errors.
10. Confirm `/characters` shows only your characters while `/` shows public plus yours.
11. Check 360px layout, bottom tabs, focus rings, and reduced motion.
12. Run the commands above.
