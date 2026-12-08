import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-neutral-950 px-4">
      <div className="w-full max-w-md text-center">
        <p className="font-serif text-sm italic text-neutral-400">
          Nothing backstage
        </p>
        <h1 className="mt-2 font-serif text-3xl text-neutral-100 sm:text-4xl">
          This door does not exist.
        </h1>
        <p className="mt-3 leading-7 text-neutral-400">
          The address may be wrong, or the page may have moved.
        </p>
        <Link href="/" className={buttonStyles({ className: "mt-6" })}>
          Back to the greenroom
        </Link>
      </div>
    </main>
  );
}
