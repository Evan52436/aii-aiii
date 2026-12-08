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
