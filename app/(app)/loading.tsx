export default function AppLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse">
      <span className="sr-only">Loading</span>
      <div className="h-4 w-24 rounded bg-surface-2" />
      <div className="mt-4 h-10 w-72 max-w-full rounded-lg bg-surface-2" />
      <div className="mt-3 h-4 w-full max-w-md rounded bg-surface-2" />
      <div className="mt-8 flex gap-3">
        <div className="h-11 w-40 rounded-xl bg-surface-2" />
        <div className="h-11 w-40 rounded-xl bg-surface-2" />
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-5">
        <div className="h-36 rounded-2xl bg-surface-2 md:col-span-3" />
        <div className="h-36 rounded-2xl bg-surface-2 md:col-span-2" />
      </div>
    </div>
  );
}
