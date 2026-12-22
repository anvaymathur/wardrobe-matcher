"use client";

import { useState } from "react";
import { goesWithAll } from "@/lib/selection";
import { groupByCategory, type ItemSummary } from "@/lib/types";
import { ItemPhoto } from "./ItemPhoto";
import { CheckIcon, RepeatOffIcon } from "./ui/icons";
import { button, field } from "./ui/styles";

const SEARCH_FROM = 16; // smaller closets fit on a screen or two

/**
 * Tap-to-pick grid, grouped by type. Items that go with everything picked so far
 * are marked; items already planned that week
 * show the day.
 */
export function ItemPicker({
  items,
  selected,
  onToggle,
  onePerType = false,
  matches,
  plannedOn,
  blocked,
}: {
  items: ItemSummary[];
  selected: string[];
  onToggle: (id: string) => void;
  onePerType?: boolean;
  matches?: Record<string, string[]>;
  /** itemId → the other days it's planned this week, e.g. ["Tue"]. */
  plannedOn?: Record<string, string[]>;
  /** Items not to repeat this week. */
  blocked?: string[];
}) {
  const [query, setQuery] = useState("");
  const [showStored, setShowStored] = useState(false);
  const stored = items.filter((i) => i.away === "STORAGE" && !selected.includes(i.id)).length;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = items.filter((i) => (showStored || i.away !== "STORAGE" || selected.includes(i.id)) && words.every((w) => `${i.name} ${i.subtype}`.toLowerCase().includes(w)));

  const isUsedUp = (id: string) => Boolean(blocked?.includes(id) && plannedOn?.[id]?.length);
  const matching = matches ? goesWithAll(items, selected, matches) : new Set<string>();
  const pickedTypes = new Set(items.filter((i) => selected.includes(i.id)).map((i) => i.category));

  return (
    <div className="flex flex-col gap-6">
      {items.length >= SEARCH_FROM && (
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find an item" aria-label="Find an item" className={field} />
      )}
      {visible.length === 0 && <p className="text-muted">Nothing called “{query}”.</p>}
      {groupByCategory(visible).map((group) => (
        <section key={group.category}>
          <h3 className="mb-2 font-medium text-muted">{group.label}</h3>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5">
            {group.items.map((item) => {
              const on = selected.includes(item.id);
              const usedUp = !on && isUsedUp(item.id);
              const match = !on && !usedUp && matching.has(item.id);
              const faded = !on && (usedUp || (onePerType && pickedTypes.has(item.category)));
              const days = on ? undefined : plannedOn?.[item.id];
              return (
                <li key={item.id} className="min-w-0">
                  <button type="button" aria-pressed={on} onClick={() => onToggle(item.id)} className="block w-full text-left">
                    <span className={`relative block rounded-2xl ring-2 ring-offset-2 ring-offset-bg transition ${on ? "ring-accent" : match ? "ring-accent/45" : "ring-transparent"}`}>
                      <ItemPhoto item={item} sizes="(min-width: 640px) 140px, 33vw" className={`aspect-square rounded-2xl transition-opacity ${faded ? "opacity-40" : ""}`} />
                      {on && (
                        <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-accent text-accent-ink">
                          <CheckIcon className="size-3.5" strokeWidth={3} />
                        </span>
                      )}
                      {(days?.length || match) && (
                        <span className={`absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium ${match && !days?.length ? "bg-accent text-accent-ink" : "bg-ink/85 text-bg"}`}>
                          {usedUp && <RepeatOffIcon className="size-3" strokeWidth={2.5} />}
                          {days?.length ? (days.length > 1 ? `${days[0]} +${days.length - 1}` : days[0]) : "Goes"}
                        </span>
                      )}
                    </span>
                    <span className="mt-1.5 block truncate text-sm leading-snug">{item.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {stored > 0 && !showStored && (
        <button type="button" onClick={() => setShowStored(true)} className={`${button("quiet", "sm")} -mt-3 self-start`}>
          Show {stored} stored {stored === 1 ? "item" : "items"}
        </button>
      )}
    </div>
  );
}
