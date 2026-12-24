"use client";

import { useEffect } from "react";
import { enterShell } from "@/lib/offline/store";
import LocalApp from "./LocalApp";

/** What the kept page contains. LocalApp is imported outright, not when needed:
 * React holds back anything that loads later for 0.3 seconds. */
export function Shell() {
  // Also when someone comes back to it from a page inside it.
  useEffect(enterShell, []);
  return (
    <div id="offline-shell" className="contents">
      <LocalApp />
    </div>
  );
}
