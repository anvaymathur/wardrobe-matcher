import type { ItemSummary } from "@/lib/types";
import { ItemPhoto } from "./ItemPhoto";

/** An outfit in one square: a single item fills it, two sit side by side, three
 * or more make a grid. */
export function OutfitCollage({ items, sizes, className = "" }: { items: ItemSummary[]; sizes: string; className?: string }) {
  const shown = items.slice(0, 4);
  return (
    <span className={`grid aspect-square gap-0.5 overflow-hidden bg-line ${shown.length > 1 ? "grid-cols-2" : ""} ${shown.length > 2 ? "grid-rows-2" : ""} ${className}`}>
      {shown.map((item, i) => (
        <ItemPhoto key={item.id} item={item} sizes={sizes} className={`size-full ${shown.length === 3 && i === 0 ? "row-span-2" : ""}`} />
      ))}
    </span>
  );
}
