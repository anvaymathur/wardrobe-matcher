import type { ClosetItem } from "@/lib/items";
import type { Outfit } from "@/lib/outfits";
import type { DayPlan } from "@/lib/planner";
import { headToToe, type ItemSummary } from "@/lib/types";
import { addDays, weekStartKey } from "@/lib/weekDates";
import type { LocalItem, Snapshot } from "./snapshot";

// The same answers as the database queries in lib/, from the copy on the phone.

const summary = ({ id, name, imagePath, category, subtype, color, away }: LocalItem): ItemSummary => ({ id, name, imagePath, category, subtype, color, away });
/** Newest first, like every list in the app. */
const newest = <T,>(rows: T[]) => [...rows].reverse();

function wornItems(data: Snapshot, itemIds: string[]): ItemSummary[] {
  const byId = new Map(data.items.map((i) => [i.id, i]));
  return headToToe(itemIds.flatMap((id) => byId.get(id) ?? []).map(summary));
}

export function closetItems(data: Snapshot): ClosetItem[] {
  const matches = new Map<string, number>();
  for (const { itemAId, itemBId } of data.pairings) {
    for (const id of [itemAId, itemBId]) matches.set(id, (matches.get(id) ?? 0) + 1);
  }
  return newest(data.items).map((item) => ({
    ...summary(item),
    away: item.away,
    color: item.color,
    favorite: item.favorite,
    matchCount: matches.get(item.id) ?? 0,
    collectionIds: data.collections.filter((c) => c.itemIds.includes(item.id)).map((c) => c.id),
  }));
}

export function pickerItems(data: Snapshot, collectionId?: string | null): ItemSummary[] {
  const only = collectionId ? data.collections.find((c) => c.id === collectionId)?.itemIds ?? [] : null;
  return newest(data.items.filter((i) => !only || only.includes(i.id))).map(summary);
}

export const itemUsage = (data: Snapshot, id: string) => ({
  outfits: newest(data.outfits.filter((o) => o.itemIds.includes(id))).map(({ id, name }) => ({ id, name })),
  dates: newest(data.plans.filter((p) => p.itemIds.includes(id))).map((p) => p.date),
});

const toOutfit = (data: Snapshot, { id, name, notes, itemIds }: Snapshot["outfits"][number]): Outfit => ({ id, name, notes, items: wornItems(data, itemIds) });
export const outfits = (data: Snapshot): Outfit[] => newest(data.outfits).map((o) => toOutfit(data, o));
export function outfit(data: Snapshot, id: string): Outfit | null {
  const row = data.outfits.find((o) => o.id === id);
  return row ? toOutfit(data, row) : null;
}

export const collections = (data: Snapshot) => newest(data.collections).map(({ id, name, itemIds }) => ({ id, name, itemCount: itemIds.length }));

export function matchMap(data: Snapshot): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const { itemAId, itemBId } of data.pairings) {
    (map[itemAId] ??= []).push(itemBId);
    (map[itemBId] ??= []).push(itemAId);
  }
  return map;
}

export function matchEditorData(data: Snapshot, item: { id: string; category: string }) {
  const others = data.items.filter((i) => i.category !== item.category).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const matched = Object.fromEntries(
    data.pairings.flatMap((p) => (p.itemAId === item.id ? [[p.itemBId, p.tier]] : p.itemBId === item.id ? [[p.itemAId, p.tier]] : [])),
  ) as Record<string, number>;
  return { others: others.map(summary), matched };
}

export function plansForRange(data: Snapshot, startKey: string, weeks: number): Record<string, DayPlan> {
  const end = addDays(startKey, weeks * 7);
  return Object.fromEntries(
    data.plans.filter((p) => p.date >= startKey && p.date < end).map((p) => [p.date, { note: p.note, items: wornItems(data, p.itemIds) }]),
  );
}

export const weekBlocks = (data: Snapshot, date: string) => data.blocks.filter((b) => b.week === weekStartKey(date)).map((b) => b.itemId);
export const wears = (data: Snapshot) => data.plans.flatMap((p) => p.itemIds.map((itemId) => ({ itemId, date: p.date })));
