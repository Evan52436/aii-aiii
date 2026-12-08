import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-800 bg-neutral-900 px-6 py-12 text-center md:py-16">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-neutral-800 text-neutral-300">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-serif text-2xl text-neutral-100">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-400">
        {description}
      </p>
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}
