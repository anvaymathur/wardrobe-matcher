"use client";

import { useEffect, useState } from "react";
import { countPhotos } from "@/lib/offline/device";
import { canGoOffline } from "@/lib/offline/store";
import { SettingsSection } from "../ui/Page";
import { useLocal } from "./useLocal";

const time = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Says whether this phone could open the app without a connection right now. */
export function OfflineSetting() {
  const items = useLocal((l) => l.view?.items.length);
  const fetchedAt = useLocal((l) => l.fetchedAt);
  const [photos, setPhotos] = useState(0);
  const [possible, setPossible] = useState(true);

  useEffect(() => {
    const look = () => {
      const can = canGoOffline();
      setPossible(can);
      if (can) void countPhotos().then(setPhotos, () => {});
    };
    const soon = window.setTimeout(look);
    const timer = window.setInterval(look, 3000); // photos arrive in the background
    return () => {
      window.clearTimeout(soon);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <SettingsSection title="Offline" note="Your clothes, outfits and plans are kept on this device, so everything but the stylist works without a connection. Add the app to your home screen so your phone keeps them. Signing out removes them.">
      <div className="flex min-h-12 flex-col justify-center py-1">
        {items === undefined ? (
          <span>{possible ? "Getting this device ready…" : "This browser can't keep a copy"}</span>
        ) : (
          <>
            <span>
              {count(items, "item")} and {count(photos, "photo")} ready to use offline
            </span>
            {fetchedAt > 0 && <span className="text-[0.9375rem] text-muted">Up to date as of {time.format(fetchedAt)}</span>}
          </>
        )}
      </div>
    </SettingsSection>
  );
}
