import { Skeleton } from "@/components/ui/skeleton";

export default function ChatListLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading chats</span>
      <Skeleton className="h-4 w-16" />
      <Skeleton className="mt-3 h-10 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-4 md:gap-4 md:p-5"
          >
            <Skeleton className="size-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-40 max-w-full" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
