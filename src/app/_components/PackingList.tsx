"use client";

import { useEffect, useState } from "react";
import { groupByCategory, type ItemSummary } from "@/lib/types";
import { ItemThumb } from "./ItemPhoto";
import { button } from "./ui/styles";

/** Tick things off as they go in the bag. The ticks stay on this device, which
 * also means they work without a signal once the page is open. */
export function PackingList({ id, items }: { id: string; items: ItemSummary[] }) {
  const key = `packed-${id}`;
  const [packed, setPacked] = useState<string[]>([]);

  useEffect(() => {
    // After a tick, so the first render matches the server's.
    const timer = window.setTimeout(() => {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        if (Array.isArray(saved)) setPacked(saved.filter((x) => typeof x === "string"));
      } catch {
        // Unreadable: start with nothing ticked.
      }
    });
    return () => window.clearTimeout(timer);
  }, [key]);

  const update = (next: string[]) => {
    setPacked(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Private browsing: it just won't be remembered.
    }
  };

  const done = items.filter((i) => packed.includes(i.id)).length;
  return (
    <div>
      <div className="mb-5 flex min-h-9 items-center justify-between gap-3">
        <p aria-live="polite" className="font-medium">
          {done === items.length ? "All packed" : `${done} of ${items.length} packed`}
        </p>
        {done > 0 && (
          <button type="button" onClick={() => update([])} className={button("quiet", "sm")}>
            Start over
          </button>
        )}
      </div>
      <div className="flex flex-col gap-6">
        {groupByCategory(items).map((group) => (
          <section key={group.category}>
            <h2 className="mb-1 font-medium text-muted">{group.label}</h2>
            <ul className="divide-y divide-line">
              {group.items.map((item) => {
                const on = packed.includes(item.id);
                return (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-center gap-3 py-2">
                      <input type="checkbox" checked={on} onChange={() => update(on ? packed.filter((p) => p !== item.id) : [...packed, item.id])} className="size-6 shrink-0 accent-accent" />
                      <span className={on ? "opacity-40" : ""}>
                        <ItemThumb item={item} size="size-14" />
                      </span>
                      <span className={`min-w-0 truncate ${on ? "text-muted line-through" : ""}`}>{item.name}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
