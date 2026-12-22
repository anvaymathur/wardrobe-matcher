"use client";

import { useSyncExternalStore } from "react";
import { todayKey } from "@/lib/weekDates";

// An installed app can sit in the background past midnight; look again when it
// comes back.
const subscribe = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};

/** Today by the device's own calendar, starting from the server's answer. */
export const useToday = (serverToday: string) => useSyncExternalStore(subscribe, () => todayKey(), () => serverToday);
