"use client";

import { useState } from "react";
import { goesWithAll } from "@/lib/selection";
import { groupByCategory, type ItemSummary } from "@/lib/types";
import { dayName, dayNumber } from "@/lib/weekDates";
import { ItemPhoto } from "./ItemPhoto";
import { CheckIcon, RepeatOffIcon } from "./ui/icons";
import { button, field } from "./ui/styles";

const SEARCH_FROM = 16; // smaller closets fit on a screen or two

/**
 * Tap-to-pick grid, grouped by type. Items that go with everything picked so far
 * are stitched round with a dashed line; items already planned that week carry
 * that day's ticket.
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
  /** itemId → the other days it's planned this week, as "YYYY-MM-DD". */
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
          <h3 className="mb-2 text-lg font-bold">{group.label}</h3>
          <ul className="grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-4 sm:gap-x-3 md:grid-cols-5">
            {group.items.map((item) => {
              const on = selected.includes(item.id);
              const usedUp = !on && isUsedUp(item.id);
              const match = !on && !usedUp && matching.has(item.id);
              const faded = !on && (usedUp || (onePerType && pickedTypes.has(item.category)));
              const days = on ? undefined : plannedOn?.[item.id];
              return (
                <li key={item.id} className="min-w-0">
                  <button type="button" aria-pressed={on} onClick={() => onToggle(item.id)} className="block w-full text-left">
                    <span className={`relative block rounded-md outline-2 outline-offset-2 transition ${on ? "outline-ink" : match ? "outline-dashed outline-ink/60" : "outline-transparent"}`}>
                      <ItemPhoto item={item} sizes="(min-width: 640px) 140px, 33vw" className={`aspect-[4/5] rounded-md transition-opacity ${faded ? "opacity-35" : ""}`} />
                      {on && (
                        <span className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-ink text-bg">
                          <CheckIcon className="size-4" strokeWidth={3} />
                        </span>
                      )}
                      {days?.length ? (
                        <span data-day={dayNumber(days[0])} className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded bg-day px-1.5 py-0.5 text-sm font-semibold leading-tight text-ticket-ink">
                          {usedUp && <RepeatOffIcon className="size-3.5" strokeWidth={2.5} />}
                          {dayName(days[0])}
                          {days.length > 1 && ` +${days.length - 1}`}
                        </span>
                      ) : (
                        match && <span className="absolute bottom-1.5 right-1.5 rounded bg-ink px-1.5 py-0.5 text-sm font-semibold leading-tight text-bg">Goes</span>
                      )}
                    </span>
                    <span className="mt-2 line-clamp-2 text-[0.9375rem] leading-tight">{item.name}</span>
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
