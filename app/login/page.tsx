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
