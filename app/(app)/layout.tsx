import Link from "next/link";

import { DesktopRail, MobileHeader, MobileTabBar } from "@/components/nav";
import { ToastProvider } from "@/components/ui/toast";
import { requireSession } from "@/lib/session";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession();

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-neutral-950 text-neutral-100">
        <Link href="#main" className="skip-link">
          Skip to content
        </Link>

        <DesktopRail />
        <MobileHeader />

        <main id="main" className="md:pl-[76px]">
          <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
            {children}
          </div>
        </main>

        <MobileTabBar />
      </div>
    </ToastProvider>
  );
}
