import { Skeleton } from "@/components/ui/skeleton";

export default function CharacterFormLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="mx-auto max-w-3xl">
      <span className="sr-only">Loading form</span>
      <Skeleton className="h-4 w-20" />
      <Skeleton className="mt-2 h-10 w-72 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      <div className="mt-6 space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5"
          >
            <Skeleton className="h-6 w-32" />
            <Skeleton className="mt-4 h-11 w-full" />
            <Skeleton className="mt-4 h-28 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
