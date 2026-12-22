"use client";

import { useRouter } from "next/navigation";
import { groupByCategory, type ItemSummary } from "@/lib/types";
import { field } from "./ui/styles";

/** The item dropdown on the parked /builder page. */
export function OutfitPicker({ items, selectedId }: { items: ItemSummary[]; selectedId?: string }) {
  const router = useRouter();
  return (
    <select aria-label="Pick an item" value={selectedId ?? ""} onChange={(e) => router.push(e.target.value ? `/builder?itemId=${e.target.value}` : "/builder")} className={field}>
      <option value="">Choose an item…</option>
      {groupByCategory(items).map((g) => (
        <optgroup key={g.category} label={g.label}>
          {g.items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name} ({i.subtype})
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
