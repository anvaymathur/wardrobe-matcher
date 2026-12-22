"use client";

import Image from "next/image";
import { useState } from "react";
import { isLocalPhoto } from "@/lib/offline/device";
import { AWAY, isAway, type ItemSummary } from "@/lib/types";
import { BoxIcon, WashIcon } from "./ui/icons";

// One tint per type, so items without a photo still look deliberate.
const TINT: Record<string, string> = {
  TOP: "bg-sky-200/70 text-sky-950 dark:bg-sky-400/20 dark:text-sky-100",
  BOTTOM: "bg-indigo-200/70 text-indigo-950 dark:bg-indigo-400/20 dark:text-indigo-100",
  OUTERWEAR: "bg-amber-200/60 text-amber-950 dark:bg-amber-400/15 dark:text-amber-100",
  SHOES: "bg-rose-200/60 text-rose-950 dark:bg-rose-400/15 dark:text-rose-100",
};

/**
 * An item's picture, filling its box: the photo, or a tinted tile with the name.
 * Photos are resized for the screen; if that fails (say the monthly allowance
 * ran out) the original is loaded, and if that fails too, the tile is shown.
 */
export function ItemPhoto({
  item,
  sizes,
  className = "",
  eager = false,
  tiny = false,
}: {
  item: Pick<ItemSummary, "name" | "imagePath" | "category" | "away">;
  /** How wide it appears, e.g. "96px", so the right size is downloaded. */
  sizes: string;
  className?: string;
  eager?: boolean;
  /** Too small for a name: show just the first letter. */
  tiny?: boolean;
}) {
  const [failed, setFailed] = useState<{ src: string | null; times: number }>({ src: null, times: 0 });
  const src = item.imagePath;
  const failures = failed.src === src ? failed.times : 0;
  const AwayIcon = item.away === "WASH" ? WashIcon : BoxIcon;

  return (
    <span className={`relative block overflow-hidden bg-raised ${className}`}>
      {src && failures < 2 ? (
        <Image
          key={failures}
          src={src}
          alt={item.name}
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          draggable={false}
          unoptimized={failures > 0 || src.endsWith(".gif") || isLocalPhoto(src)}
          onError={() => setFailed({ src, times: failures + 1 })}
          className="object-cover"
        />
      ) : (
        <span
          title={item.name}
          className={`absolute inset-0 flex items-center justify-center p-1.5 text-center font-medium leading-tight ${TINT[item.category] ?? ""}`}
        >
          {tiny ? item.name.charAt(0).toUpperCase() : <span className="line-clamp-3 text-xs [overflow-wrap:anywhere] sm:text-sm">{item.name}</span>}
        </span>
      )}
      {isAway(item.away) && (
        <span role="img" aria-label={AWAY[item.away]} title={AWAY[item.away]} className={`absolute bottom-1 left-1 grid place-items-center rounded-md bg-ink/85 text-bg ${tiny ? "size-4" : "size-6"}`}>
          <AwayIcon className={tiny ? "size-3" : "size-4"} />
        </span>
      )}
    </span>
  );
}

/** A square thumbnail. */
export function ItemThumb({ item, size = "size-16" }: { item: ItemSummary; size?: string }) {
  return <ItemPhoto item={item} sizes="96px" className={`shrink-0 rounded-xl ${size}`} />;
}
