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
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-danger/10 text-danger">
          <AlertTriangle className="size-5" aria-hidden />
        </span>
        <h1 className="mt-4 font-serif text-2xl">Something broke backstage.</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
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
          <Link
            href="/"
            className={buttonStyles({ variant: "secondary" })}
          >
            Back to the greenroom
          </Link>
        </div>
      </div>
    </main>
  );
}
