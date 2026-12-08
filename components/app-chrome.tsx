"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { DesktopRail, MobileHeader, MobileTabBar } from "@/components/nav";
import { cn } from "@/lib/utils";

const CHAT_ROOM = /^\/chats\/[^/]+\/?$/;

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const fullscreen = CHAT_ROOM.test(pathname);

  return (
    <div
      className={cn(
        "min-h-dvh bg-neutral-950 text-neutral-100",
        fullscreen && "h-dvh",
      )}
    >
      <Link href="#main" className="skip-link">
        Skip to content
      </Link>

      <DesktopRail />
      {fullscreen ? null : <MobileHeader />}

      <main
        id="main"
        className={cn("md:pl-[76px]", fullscreen && "h-full")}
      >
        <div
          className={cn(
            "mx-auto w-full max-w-6xl px-4 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10",
            fullscreen && "h-full max-w-none p-0 md:px-0 md:pb-0 md:pt-0",
          )}
        >
          {children}
        </div>
      </main>

      {fullscreen ? null : <MobileTabBar />}
    </div>
  );
}
