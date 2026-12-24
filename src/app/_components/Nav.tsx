"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { isShellDocument } from "@/lib/offline/device";
import { CalendarIcon, ChatIcon, GearIcon, HangerIcon, OutfitIcon, PlusIcon } from "./ui/icons";
import { button, iconButton } from "./ui/styles";

const TABS = [
  { href: "/", label: "Closet", Icon: HangerIcon, paths: ["/items", "/collections", "/insights"] },
  { href: "/week", label: "Week", Icon: CalendarIcon, paths: ["/week"] },
  { href: "/outfits", label: "Outfits", Icon: OutfitIcon, paths: ["/outfits"] },
  { href: "/assistant", label: "Stylist", Icon: ChatIcon, paths: ["/assistant"] },
];
const NEW = "/items/new";

const isActive = (tab: (typeof TABS)[number], pathname: string) =>
  pathname !== NEW && (pathname === tab.href || tab.paths.some((p) => pathname.startsWith(p)));

const never = () => () => {};

/** The address, except while React matches itself to a kept offline page: that
 * was drawn for /offline, whatever address it's being shown at. */
function useShownPathname() {
  const pathname = usePathname();
  const settled = useSyncExternalStore(never, () => true, () => false);
  return !settled && isShellDocument() ? "/offline" : pathname;
}

/** Top bar on larger screens, tab bar on phones. The tab you're on is marked in
 * today's ticket color. */
export function Nav() {
  const pathname = useShownPathname();
  if (pathname === "/signin") return null;
  const current = (tab: (typeof TABS)[number]) => (isActive(tab, pathname) ? "page" : undefined);

  const tab = (t: (typeof TABS)[number]) => (
    <Link key={t.href} href={t.href} aria-current={current(t)} className="group flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted aria-[current]:text-ink">
      <span className="grid h-7 w-14 place-items-center rounded-full transition-colors group-aria-[current]:bg-day group-aria-[current]:text-ticket-ink">
        <t.Icon className="size-[1.375rem]" />
      </span>
      {t.label}
    </Link>
  );

  return (
    <>
      <header className="order-first hidden sm:block">
        <nav aria-label="Main" className="mx-auto flex h-18 w-full max-w-6xl items-center gap-1 px-6">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={current(t)}
              className="rounded-full px-4 py-2 font-semibold text-muted transition-colors hover:text-ink aria-[current]:bg-day aria-[current]:text-ticket-ink"
            >
              {t.label}
            </Link>
          ))}
          <Link href={NEW} className={`${button("primary", "sm")} ml-auto`}>
            <PlusIcon /> Add item
          </Link>
          <Link href="/settings" aria-label="Settings" aria-current={pathname.startsWith("/settings") ? "page" : undefined} className={`${iconButton} aria-[current]:bg-day aria-[current]:text-ticket-ink`}>
            <GearIcon />
          </Link>
        </nav>
      </header>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex h-tabbar items-stretch border-t border-line bg-bg px-1 pb-[env(safe-area-inset-bottom)] sm:hidden">
        {TABS.slice(0, 2).map(tab)}
        <Link href={NEW} aria-label="Add item" aria-current={pathname === NEW ? "page" : undefined} className="grid w-16 shrink-0 place-items-center">
          <span className="grid size-12 place-items-center rounded-full bg-ink text-bg">
            <PlusIcon className="size-6" />
          </span>
        </Link>
        {TABS.slice(2).map(tab)}
      </nav>
    </>
  );
}
