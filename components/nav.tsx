"use client";

import {
  Home,
  MessagesSquare,
  Plus,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Brand, BrandMark } from "@/components/brand";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/chats", label: "Chats", icon: MessagesSquare },
  { href: "/create", label: "Create", icon: Plus },
  {
    href: "/characters",
    label: "My Characters",
    shortLabel: "Characters",
    icon: Users,
  },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function DesktopRail() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col items-center border-r border-neutral-800 bg-neutral-900 py-5 md:flex">
      <Link href="/" aria-label="Greenroom, home" className="rounded-xl">
        <BrandMark />
      </Link>

      <nav aria-label="Main" className="mt-8 flex flex-1 flex-col gap-1.5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={cn(
                "grid size-11 place-items-center rounded-xl text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-100",
                active && "bg-neutral-800 text-neutral-100",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col items-center gap-2">
        <ThemeToggle />
        <LogoutButton variant="icon" />
      </div>
    </aside>
  );
}

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4 md:hidden">
      <Brand />
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <LogoutButton variant="icon" />
      </div>
    </header>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-800 bg-neutral-950 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 pt-2 text-[11px] font-medium text-neutral-400 transition-colors hover:text-neutral-100",
                  active && "text-neutral-100",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span>{item.shortLabel ?? item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
