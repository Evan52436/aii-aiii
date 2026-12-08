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
