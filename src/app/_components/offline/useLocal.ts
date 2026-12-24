"use client";

import { useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { getLocal, getServerLocal, goingTo, leaveShell, openLocally, showLocal, subscribe, type Local } from "@/lib/offline/store";

/** One thing from the phone's memory. `pick` must return a stored value, not
 * build a new one. */
export const useLocal = <T,>(pick: (local: Local) => T): T => useSyncExternalStore(subscribe, () => pick(getLocal()), () => pick(getServerLocal()));

export const useOnline = () => useLocal((l) => l.online);

/** Like `useRouter`, but pages also open without a connection. */
export function useNav() {
  const router = useRouter();
  return useMemo(() => {
    const go = (href: string, replace: boolean) => {
      if (getLocal().local && !leaveShell()) return openLocally(href, replace);
      goingTo(href);
      router[replace ? "replace" : "push"](href);
    };
    return {
      push: (href: string) => go(href, false),
      replace: (href: string) => go(href, true),
      refresh: () => (getLocal().local ? showLocal() : router.refresh()),
    };
  }, [router]);
}
