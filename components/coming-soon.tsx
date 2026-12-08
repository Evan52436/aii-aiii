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
      <div className="rounded-2xl border border-border bg-surface p-6 md:p-8">
        <p className="text-sm font-medium text-accent-strong">Still being built</p>
        <h1 className="mt-2 font-serif text-3xl leading-tight md:text-4xl">
          {title}
        </h1>
        <p className="mt-3 leading-7 text-muted">{description}</p>
        <p className="mt-5 border-t border-border pt-5 text-sm leading-6 text-muted">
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
