import type { Metadata } from "next";

import { LogoutButton } from "@/components/logout-button";
import { PersonaManager } from "@/components/persona-manager";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUserId } from "@/lib/auth";
import { listPersonas } from "@/lib/personas-data";

export const metadata: Metadata = {
  title: "Settings",
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const userId = await getCurrentUserId();
  const personas = await listPersonas(userId);

  return (
    <div className="max-w-2xl">
      <header>
        <h1 className="font-serif text-3xl sm:text-4xl">Settings</h1>
        <p className="mt-2 leading-7 text-muted">
          How this greenroom looks, who you are in the scene, and how the model
          answers.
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
          aria-labelledby="persona-heading"
          className="rounded-2xl border border-border bg-surface p-5 md:p-6"
        >
          <h2 id="persona-heading" className="font-serif text-xl">
            You, in the story
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Build a persona for each role you play. A character reads the one
            picked in its chat before every reply, so it treats you as a person
            with a history rather than a stranger. It is part of the prompt that
            is cached after the first message in a chat, so later replies are
            not slower.
          </p>
          <PersonaManager initialPersonas={personas} />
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
            Temperature stays at 0.9 and reply length is capped at 70 tokens.
            A chat without a persona falls back to the default one, then to a
            neutral &quot;User&quot;.
          </p>
        </section>
      </div>
    </div>
  );
}
