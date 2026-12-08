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
