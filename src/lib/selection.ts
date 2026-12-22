import type { ItemSummary } from "@/lib/types";

/** Tap an item on or off. With `onePerType`, picking one drops any other of the
 * same type, since an outfit has one top, one bottom and so on. */
export function toggleItem(selected: string[], id: string, items: ItemSummary[], onePerType: boolean): string[] {
  if (selected.includes(id)) return selected.filter((s) => s !== id);
  if (!onePerType) return [...selected, id];
  const type = new Map(items.map((i) => [i.id, i.category]));
  return [...selected.filter((s) => type.get(s) !== type.get(id)), id];
}

/** Unpicked items that are matched with every picked item of another type. */
export function goesWithAll(items: ItemSummary[], selected: string[], matches: Record<string, string[]>): Set<string> {
  const picked = items.filter((i) => selected.includes(i.id));
  return new Set(
    items
      .filter((item) => {
        if (selected.includes(item.id)) return false;
        const others = picked.filter((p) => p.category !== item.category);
        return others.length > 0 && others.every((p) => matches[item.id]?.includes(p.id));
      })
      .map((i) => i.id),
  );
}
