import { ButtonLink } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div>
      <header className="max-w-2xl">
        <p className="font-serif text-sm italic text-accent-strong">Backstage</p>
        <h1 className="mt-2 text-balance font-serif text-4xl leading-[1.05] sm:text-5xl">
          The room is quiet.
        </h1>
        <p className="mt-4 max-w-xl leading-7 text-muted">
          No characters yet. Write a persona, give it a greeting, and this page
          becomes the cast you come back to.
        </p>
      </header>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <ButtonLink href="/create">Create a character</ButtonLink>
        <ButtonLink href="/characters" variant="secondary">
          See my characters
        </ButtonLink>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-5">
        <section className="rounded-2xl border border-border bg-surface p-6 md:col-span-3">
          <h2 className="font-serif text-2xl">A room with one key</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Characters, chats, and settings live in your own Postgres database.
            The model answers from the address you choose, so the conversation
            never routes through a stranger&apos;s server.
          </p>
        </section>

        <section className="rounded-2xl border border-dashed border-border p-6 md:col-span-2">
          <h2 className="font-serif text-2xl">A cast you can read</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Portraits, taglines, and tags turn a list of names into a lineup you
            can scan at a glance.
          </p>
        </section>
      </div>
    </div>
  );
}
