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
