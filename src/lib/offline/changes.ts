import { isAway, isValidTier, type Away } from "@/lib/types";
import {
  cleanIds,
  cleanText,
  pairKey,
  readCollection,
  readItem,
  readNote,
  readOutfit,
  requireDate,
  requireText,
  UserError,
  type CollectionInput,
  type ItemInput,
  type OutfitInput,
  type PlanInput,
} from "@/lib/validate";
import { dayName, monthDay, weekStartKey } from "@/lib/weekDates";
import type { Snapshot } from "./snapshot";

// What each change does to the copy of the data on the phone. Every one mirrors
// the server action of the same name in lib/actions; test/offline.test.ts runs
// both and checks they agree. Each can safely be sent to the server twice.

/** The changes that can wait for a connection, and what they take. */
export type Changes = {
  createItem: [input: ItemInput & { id: string }];
  updateItem: [id: string, input: ItemInput];
  deleteItem: [id: string];
  setFavorite: [id: string, favorite: boolean];
  setAway: [ids: string[], away: Away | null];
  setMatch: [itemId: string, otherId: string, tier: number];
  removeMatch: [itemId: string, otherId: string];
  createOutfit: [input: OutfitInput & { id: string }];
  updateOutfit: [id: string, input: OutfitInput];
  deleteOutfit: [id: string];
  planOutfit: [id: string, date: string];
  createCollection: [input: CollectionInput & { id: string }];
  updateCollection: [id: string, input: CollectionInput];
  deleteCollection: [id: string];
  savePlan: [date: string, plan: PlanInput];
  clearPlan: [date: string];
  setWeekBlock: [date: string, itemId: string, blocked: boolean];
  deleteChatThread: [id: string];
};
export type ChangeName = keyof Changes;
export type Change = { [N in ChangeName]: { name: N; args: Changes[N] } }[ChangeName];

type Apply = { [N in ChangeName]: (data: Snapshot, at: string, ...args: Changes[N]) => Partial<Snapshot> };

const without = <T extends { id: string }>(rows: T[], id: string) => rows.filter((r) => r.id !== id);
const patch = <T extends { id: string }>(rows: T[], id: string, change: Partial<T>) => rows.map((r) => (r.id === id ? { ...r, ...change } : r));
const sameId = (id: string) => (row: { id: string }) => row.id === id;

function ownedIds(data: Snapshot, value: unknown): string[] {
  const have = new Set(data.items.map((i) => i.id));
  return cleanIds(value).filter((id) => have.has(id));
}
function someIds(data: Snapshot, value: unknown): string[] {
  const ids = ownedIds(data, value);
  if (ids.length === 0) throw new UserError("Pick at least one item");
  return ids;
}
function must<T>(found: T | undefined, what: string): T {
  if (!found) throw new UserError(`${what} no longer exists`);
  return found;
}
/** Put a plan on a day, replacing what's there; null clears it. */
function onDay(data: Snapshot, date: string, plan: { note: string | null; itemIds: string[] } | null) {
  const rest = data.plans.filter((p) => p.date !== date);
  return { plans: plan ? [...rest, { date, ...plan }].sort((a, b) => a.date.localeCompare(b.date)) : rest };
}

const APPLY: Apply = {
  createItem(data, at, input) {
    const fields = readItem(input);
    if (data.items.some(sameId(input.id))) return {};
    return {
      items: [...data.items, { id: input.id, ...fields, imagePath: cleanText(input.imageUrl, 2000) || null, favorite: false, away: null, createdAt: at }],
      collections: data.collections.map((c) => (c.id === input.collectionId ? { ...c, itemIds: [...c.itemIds, input.id] } : c)),
    };
  },
  updateItem(data, _at, id, input) {
    const fields = readItem(input);
    const item = must(data.items.find(sameId(id)), "That item");
    const imagePath = cleanText(input.imageUrl, 2000) || (input.removeImage ? null : item.imagePath);
    return { items: patch(data.items, id, { ...fields, imagePath }) };
  },
  deleteItem(data, _at, id) {
    const drop = <T extends { itemIds: string[] }>(rows: T[]) => rows.map((r) => (r.itemIds.includes(id) ? { ...r, itemIds: r.itemIds.filter((i) => i !== id) } : r));
    return {
      items: without(data.items, id),
      pairings: data.pairings.filter((p) => p.itemAId !== id && p.itemBId !== id),
      blocks: data.blocks.filter((b) => b.itemId !== id),
      outfits: drop(data.outfits),
      collections: drop(data.collections),
      plans: drop(data.plans),
    };
  },
  setFavorite(data, _at, id, favorite) {
    must(data.items.find(sameId(id)), "That item");
    return { items: patch(data.items, id, { favorite: favorite === true }) };
  },
  setAway(data, _at, ids, away) {
    if (away !== null && !isAway(away)) throw new UserError("Choose the wash or storage");
    const owned = ownedIds(data, ids);
    must(owned[0], "That item");
    return { items: data.items.map((i) => (owned.includes(i.id) ? { ...i, away } : i)) };
  },
  setMatch(data, _at, itemId, otherId, tier) {
    if (!isValidTier(tier)) throw new UserError("Choose a strength from 1 to 3");
    const items = data.items.filter((i) => i.id === itemId || i.id === otherId);
    if (items.length !== 2) throw new UserError("One of those items no longer exists");
    if (items[0].category === items[1].category) throw new UserError("Two items of the same type can't be matched");
    const { pairings } = APPLY.removeMatch(data, _at, itemId, otherId);
    return { pairings: [...pairings!, { ...pairKey(itemId, otherId), tier }] };
  },
  removeMatch(data, _at, itemId, otherId) {
    const key = pairKey(itemId, otherId);
    return { pairings: data.pairings.filter((p) => p.itemAId !== key.itemAId || p.itemBId !== key.itemBId) };
  },
  createOutfit(data, at, input) {
    const outfit = { id: input.id, ...readOutfit(input), createdAt: at, itemIds: someIds(data, input.itemIds) };
    return data.outfits.some(sameId(input.id)) ? {} : { outfits: [...data.outfits, outfit] };
  },
  updateOutfit(data, _at, id, input) {
    const fields = { ...readOutfit(input), itemIds: someIds(data, input.itemIds) };
    must(data.outfits.find(sameId(id)), "That outfit");
    return { outfits: patch(data.outfits, id, fields) };
  },
  deleteOutfit: (data, _at, id) => ({ outfits: without(data.outfits, id) }),
  planOutfit(data, _at, id, date) {
    const outfit = must(data.outfits.find(sameId(id)), "That outfit");
    const note = data.plans.find((p) => p.date === date)?.note ?? null;
    return onDay(data, requireDate(date), { note, itemIds: outfit.itemIds });
  },
  createCollection(data, at, input) {
    const collection = { id: input.id, ...readCollection(input), createdAt: at, itemIds: someIds(data, input.itemIds) };
    return data.collections.some(sameId(input.id)) ? {} : { collections: [...data.collections, collection] };
  },
  updateCollection(data, _at, id, input) {
    const fields = { ...readCollection(input), itemIds: someIds(data, input.itemIds) };
    must(data.collections.find(sameId(id)), "That collection");
    return { collections: patch(data.collections, id, fields) };
  },
  deleteCollection: (data, _at, id) => ({ collections: without(data.collections, id) }),
  savePlan(data, _at, date, plan) {
    const day = requireDate(date);
    const itemIds = ownedIds(data, plan?.itemIds);
    const note = readNote(plan);
    return onDay(data, day, itemIds.length || note ? { note, itemIds } : null);
  },
  clearPlan: (data, _at, date) => onDay(data, requireDate(date), null),
  setWeekBlock(data, _at, date, itemId, blocked) {
    const week = weekStartKey(requireDate(date));
    must(data.items.find(sameId(itemId)), "That item");
    const rest = data.blocks.filter((b) => b.week !== week || b.itemId !== itemId);
    return { blocks: blocked === true ? [...rest, { week, itemId }] : rest };
  },
  deleteChatThread: (data, _at, id) => ({ threads: without(data.threads, id) }),
};

/** The data after a change. Throws `UserError` if it isn't allowed. */
export function applyChange(data: Snapshot, { name, args }: Change, at: string): Snapshot {
  const apply = APPLY[name] as (data: Snapshot, at: string, ...args: unknown[]) => Partial<Snapshot>;
  return { ...data, ...apply(data, at, ...args) };
}

/** What a change was about, by name, for when it can't be saved. */
export function subjectOf(data: Snapshot, { name, args }: Change): string {
  const first: unknown = args[0];
  if (name === "savePlan" || name === "clearPlan") return `${dayName(args[0])}, ${monthDay(args[0])}`;
  if (first && typeof first === "object" && "name" in first) return String(first.name);
  const id = name === "setWeekBlock" ? args[1] : Array.isArray(first) ? first[0] : first;
  const row = [...data.items, ...data.outfits, ...data.collections].find((r) => r.id === id);
  return row?.name ?? data.threads.find((t) => t.id === id)?.title ?? "Something";
}

const planOn = (data: Snapshot, date: string) => data.plans.find((p) => p.date === date);

/** Swapping twice would undo itself, so it's kept as what each day ends up with. */
export function swapAsChanges(data: Snapshot, from: string, to: string): Change[] {
  if (requireDate(from) === requireDate(to)) return [];
  const put = (date: string, plan: ReturnType<typeof planOn>): Change =>
    plan ? { name: "savePlan", args: [date, { itemIds: plan.itemIds, note: plan.note ?? "" }] } : { name: "clearPlan", args: [date] };
  return [put(from, planOn(data, to)), put(to, planOn(data, from))];
}

/** Copying a day into Outfits is making an outfit with the day's items. */
export function planAsOutfit(data: Snapshot, date: string, name: string, id: string): Change {
  const plan = planOn(data, requireDate(date));
  if (!plan?.itemIds.length) throw new UserError("Nothing is planned that day");
  return { name: "createOutfit", args: [{ id, name: requireText(name, 80, "Give the outfit a name"), itemIds: plan.itemIds }] };
}
