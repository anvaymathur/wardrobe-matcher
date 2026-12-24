import Link from "@/app/_components/ui/Link";
import type { ItemSummary } from "@/lib/types";
import { ItemPhoto } from "./ItemPhoto";

/** An outfit laid out the way it's worn: the top above the bottom, with the
 * jacket beside them and shoes at the foot. */
export function OutfitCollage({
  items,
  sizes,
  className = "",
  eager,
  linked = false,
}: {
  items: ItemSummary[];
  /** How wide the whole picture appears. */
  sizes: string;
  className?: string;
  eager?: boolean;
  /** Each piece opens its page. */
  linked?: boolean;
}) {
  const body = items.filter((i) => i.category === "TOP" || i.category === "BOTTOM");
  const beside = items.filter((i) => !body.includes(i));
  const both = body.length > 0 && beside.length > 0;

  const piece = (item: ItemSummary, alone: boolean) => {
    const photo = <ItemPhoto item={item} sizes={sizes} eager={eager} className="size-full" />;
    // Beside the others, shoes sit square at the foot, and a jacket on its own
    // stops at the hip.
    const shape = !both || body.includes(item) ? "flex-1" : item.category === "SHOES" ? "mt-auto aspect-square w-full shrink-0" : alone ? "h-3/5" : "flex-1";
    const box = `block min-h-0 overflow-hidden rounded ${shape}`;
    return linked ? (
      <Link key={item.id} href={`/items/${item.id}`} aria-label={item.name} className={box}>
        {photo}
      </Link>
    ) : (
      <span key={item.id} className={box}>
        {photo}
      </span>
    );
  };

  return (
    <span className={`flex aspect-[4/5] gap-1 rounded-md ${className}`}>
      {body.length > 0 && <span className={`flex min-w-0 flex-col gap-1 ${both ? "flex-[1.3]" : "flex-1"}`}>{body.map((i) => piece(i, false))}</span>}
      {beside.length > 0 && <span className="flex min-w-0 flex-1 flex-col gap-1">{beside.map((i) => piece(i, both && beside.length === 1))}</span>}
    </span>
  );
}
