import { Skeleton } from "@/components/ui/skeleton";

export default function ChatLoading() {
  return (
    <div
      className="mx-auto flex h-[calc(100dvh-17rem)] min-h-[28rem] max-w-3xl flex-col md:h-[calc(100dvh-8rem)]"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Loading chat</span>
      <header className="flex items-center gap-3 pb-4">
        <Skeleton className="size-10 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900">
        <div className="flex-1 space-y-4 p-4 md:p-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className={index % 2 === 0 ? "flex justify-start" : "flex justify-end"}
            >
              <Skeleton
                className={
                  index % 2 === 0
                    ? "h-16 w-3/5 rounded-2xl"
                    : "h-12 w-2/5 rounded-2xl"
                }
              />
            </div>
          ))}
        </div>
        <div className="border-t border-neutral-800 p-3 md:p-4">
          <Skeleton className="h-[52px] w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
