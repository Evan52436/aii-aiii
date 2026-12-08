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
