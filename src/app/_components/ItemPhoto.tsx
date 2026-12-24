"use client";

import Image from "next/image";
import { useState } from "react";
import { isLocalPhoto } from "@/lib/offline/device";
import { AWAY, isAway, type ItemSummary } from "@/lib/types";
import { Garment } from "./ui/Garment";
import { BoxIcon, WashIcon } from "./ui/icons";

/**
 * An item's picture, filling its box: the photo, or a drawing of it.
 * Photos are resized for the screen; if that fails (say the monthly allowance
 * ran out) the original is loaded, and if that fails too, the drawing is shown.
 */
export function ItemPhoto({
  item,
  sizes,
  className = "",
  eager = false,
  tiny = false,
}: {
  item: Pick<ItemSummary, "name" | "imagePath" | "category" | "color" | "away">;
  /** How wide it appears, e.g. "96px", so the right size is downloaded. */
  sizes: string;
  className?: string;
  eager?: boolean;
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
          // Photos already on the phone appear with the page, not a moment after.
          decoding="sync"
          draggable={false}
          unoptimized={failures > 0 || src.endsWith(".gif") || isLocalPhoto(src)}
          onError={() => setFailed({ src, times: failures + 1 })}
          className="object-cover"
        />
      ) : (
        <span role="img" aria-label={item.name} title={item.name} className="absolute inset-0 grid place-items-center bg-tile">
          <Garment category={item.category} color={item.color} className="size-full max-h-40 max-w-40 p-[8%]" />
        </span>
      )}
      {isAway(item.away) && (
        <span role="img" aria-label={AWAY[item.away]} title={AWAY[item.away]} className={`absolute bottom-1 left-1 grid place-items-center rounded-full bg-ink text-bg ${tiny ? "size-4" : "size-6"}`}>
          <AwayIcon className={tiny ? "size-3" : "size-4"} />
        </span>
      )}
    </span>
  );
}

/** A small picture, a little taller than it is wide, like clothes are. */
export function ItemThumb({ item, size = "w-14" }: { item: ItemSummary; /** Its width. */ size?: string }) {
  return <ItemPhoto item={item} sizes="96px" className={`aspect-[4/5] shrink-0 rounded-md ${size}`} />;
}
