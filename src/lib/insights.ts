import type { ClosetItem } from "@/lib/items";
import { addDays } from "@/lib/weekDates";

export type Wear = { itemId: string; date: string };
export type WornItem = { item: ClosetItem; times: number; last: string | null };

const LEFT_OUT_DAYS = 45;

/**
 * What the plans say about the closet. A planned day counts as worn once it has
 * arrived. "Left out" is anything not worn lately, longest-neglected first, and
 * only once there's enough history for that to mean something.
 */
export function closetInsights(items: ClosetItem[], wears: Wear[], today: string) {
  const past = wears.filter((w) => w.date <= today);
  const dates = new Map<string, string[]>();
  for (const { itemId, date } of past) dates.set(itemId, [...(dates.get(itemId) ?? []), date]);

  const worn: WornItem[] = items.map((item) => {
    const days = dates.get(item.id) ?? [];
    return { item, times: days.length, last: days.reduce<string | null>((a, b) => (a && a > b ? a : b), null) };
  });

  const plannedDays = new Set(past.map((w) => w.date));
  const cutoff = addDays(today, -LEFT_OUT_DAYS);
  const hasHistory = [...plannedDays].some((d) => d <= addDays(today, -14));

  return {
    daysPlanned: plannedDays.size,
    mostWorn: worn.filter((w) => w.times > 0).sort((a, b) => b.times - a.times || a.item.name.localeCompare(b.item.name)).slice(0, 6),
    leftOut: hasHistory
      ? worn
          .filter((w) => w.item.away !== "STORAGE" && (w.last === null || w.last < cutoff))
          .sort((a, b) => (a.last ?? "").localeCompare(b.last ?? "") || a.item.name.localeCompare(b.item.name))
          .slice(0, 9)
      : [],
    wornShare: items.length ? Math.round((worn.filter((w) => w.times > 0).length / items.length) * 100) : 0,
  };
}
