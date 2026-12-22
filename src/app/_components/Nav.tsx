"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { isShellDocument } from "@/lib/offline/device";
import { CalendarIcon, ChatIcon, HangerIcon, OutfitIcon, PlusIcon, SlidersIcon } from "./ui/icons";

const TABS = [
  { href: "/", label: "Closet", Icon: HangerIcon, paths: ["/items", "/collections", "/insights"] },
  { href: "/week", label: "Week", Icon: CalendarIcon, paths: ["/week"] },
  { href: "/outfits", label: "Outfits", Icon: OutfitIcon, paths: ["/outfits"] },
  { href: "/assistant", label: "Stylist", Icon: ChatIcon, paths: ["/assistant"] },
  { href: "/settings", label: "Settings", Icon: SlidersIcon, paths: ["/settings"] },
];

const isActive = (tab: (typeof TABS)[number], pathname: string) =>
  pathname === tab.href || tab.paths.some((p) => pathname.startsWith(p));

const never = () => () => {};

/** The address, except while React matches itself to a kept offline page: that
 * was drawn for /offline, whatever address it's being shown at. */
function useShownPathname() {
  const pathname = usePathname();
  const settled = useSyncExternalStore(never, () => true, () => false);
  return !settled && isShellDocument() ? "/offline" : pathname;
}

/** Top bar on larger screens, tab bar on phones. */
export function Nav() {
  const pathname = useShownPathname();
  if (pathname === "/signin") return null;

  return (
    <>
      <header className="order-first hidden border-b border-line bg-surface sm:block">
        <nav aria-label="Main" className="mx-auto flex h-16 w-full max-w-6xl items-center gap-1 px-6">
          <Link href="/" className="mr-5 font-display text-lg font-semibold tracking-tight">
            Wardrobe
          </Link>
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive(tab, pathname) ? "page" : undefined}
              className="rounded-lg px-3 py-2 text-[0.9375rem] font-medium text-muted hover:text-ink aria-[current]:bg-raised aria-[current]:text-ink"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </header>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex h-tabbar items-stretch border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden">
        {TABS.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive(tab, pathname) ? "page" : undefined}
            className="flex flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium text-muted aria-[current]:text-accent"
          >
            <tab.Icon className="size-[1.375rem]" />
            {tab.label}
          </Link>
        ))}
      </nav>

      {pathname === "/" && (
        <Link
          href="/items/new"
          aria-label="Add item"
          className="fixed bottom-[calc(var(--spacing-tabbar)+1rem)] right-4 z-30 grid size-14 place-items-center rounded-2xl bg-accent text-accent-ink shadow-lg sm:hidden"
        >
          <PlusIcon className="size-7" />
        </Link>
      )}
    </>
  );
}
