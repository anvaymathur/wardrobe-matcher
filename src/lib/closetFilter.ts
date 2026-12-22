import type { ClosetItem } from "@/lib/items";
import { isAway, isCategory, type Away } from "@/lib/types";

export const SORTS = { newest: "Newest", name: "Name", matches: "Most matched" } as const;
export type Sort = keyof typeof SORTS;

export type ClosetFilter = {
  q: string;
  category: string | null;
  favorite: boolean;
  unmatched: boolean;
  /** Show only what's in the wash or stored. Stored items are hidden otherwise. */
  away: Away | null;
  sort: Sort;
};

export const NO_FILTER: ClosetFilter = { q: "", category: null, favorite: false, unmatched: false, away: null, sort: "newest" };

/** Items arrive newest first, so that order is kept unless another is chosen. */
export function filterCloset(items: ClosetItem[], filter: ClosetFilter): ClosetItem[] {
  const words = filter.q.toLowerCase().split(/\s+/).filter(Boolean);
  const kept = items.filter((item) => {
    if (filter.away ? item.away !== filter.away : item.away === "STORAGE") return false;
    if (filter.category && item.category !== filter.category) return false;
    if (filter.favorite && !item.favorite) return false;
    if (filter.unmatched && item.matchCount > 0) return false;
    const text = `${item.name} ${item.subtype} ${item.color ?? ""}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  if (filter.sort === "name") return kept.sort((a, b) => a.name.localeCompare(b.name));
  if (filter.sort === "matches") {
    return kept.sort((a, b) => b.matchCount - a.matchCount || a.name.localeCompare(b.name));
  }
  return kept;
}

type Params = { get(name: string): string | null };

export function readFilter(params: Params): ClosetFilter {
  const category = params.get("category");
  const sort = params.get("sort");
  const away = params.get("away");
  return {
    q: params.get("q") ?? "",
    category: isCategory(category) ? category : null,
    favorite: params.get("favorite") === "1",
    unmatched: params.get("unmatched") === "1",
    away: isAway(away) ? away : null,
    sort: sort && Object.hasOwn(SORTS, sort) ? (sort as Sort) : "newest",
  };
}

/** The filter as a query string ("" when nothing is set), for the address bar. */
export function writeFilter(filter: ClosetFilter): string {
  const params = new URLSearchParams();
  if (filter.q.trim()) params.set("q", filter.q.trim());
  if (filter.category) params.set("category", filter.category);
  if (filter.favorite) params.set("favorite", "1");
  if (filter.unmatched) params.set("unmatched", "1");
  if (filter.away) params.set("away", filter.away);
  if (filter.sort !== "newest") params.set("sort", filter.sort);
  const query = params.toString();
  return query ? `?${query}` : "";
}
