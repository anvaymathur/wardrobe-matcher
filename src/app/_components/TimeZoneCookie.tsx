"use client";

import { useEffect } from "react";
import { setCookie } from "@/lib/cookies";

/** Tells the server which time zone "today" is in (see lib/today.ts). */
export function TimeZoneCookie() {
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone) setCookie("tz", zone);
  }, []);
  return null;
}
