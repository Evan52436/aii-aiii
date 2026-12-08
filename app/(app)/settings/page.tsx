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
            Chat uses the display name, your persona, and temperature stored in
            user settings. Until this form exists, a missing row falls back to
            &quot;User&quot;, an empty persona, and 0.9.
          </p>
          <p className="mt-3 text-sm text-muted">
            Editing arrives with the chat settings drawer.
          </p>
        </section>
      </div>
    </div>
  );
}
