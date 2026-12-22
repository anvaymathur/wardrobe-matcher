import * as collections from "@/lib/actions/collections";
import * as items from "@/lib/actions/items";
import * as outfits from "@/lib/actions/outfits";
import * as pairings from "@/lib/actions/pairings";
import * as planner from "@/lib/actions/planner";
import * as stylist from "@/lib/actions/stylist";
import { readCookie } from "@/lib/cookies";
import type { DayPlan } from "@/lib/planner";
import type { ActionResult } from "@/lib/result";
import type { Away } from "@/lib/types";
import { uploadPhoto } from "@/lib/uploadPhoto";
import { UserError, type CollectionInput, type ItemInput, type OutfitInput, type PlanInput } from "@/lib/validate";
import { planAsOutfit, swapAsChanges, type Change } from "./changes";
import { isLocalPhoto, keepPhoto } from "./device";
import { plansForRange } from "./queries";
import type { Snapshot } from "./snapshot";
import { alreadySaved, getLocal, keepChanges, reachable, showLocal } from "./store";

// How the screens save things. Each of these is the server action of the same
// name, except that without a connection the change is kept on the phone and
// sent later. Screens should use these, not lib/actions, for anything here.

const WAIT = 10_000; // then a slow connection counts as none

const NO_COPY = "That needs a connection. Open the app once while you're online and it will work offline after that.";

type Keep = (data: Snapshot) => Change[];

/** Save now with `direct`, or keep the change for later. Without `direct`, it's
 * always kept. */
async function save<T>(direct: (() => Promise<ActionResult<T>>) | null, keep: Keep, data: T): Promise<ActionResult<T>> {
  if (direct && !getLocal().local && navigator.onLine) {
    // The same change can arrive twice without harm, so if there's no answer
    // it's kept and sent again rather than left in doubt.
    const slow = new Promise<null>((done) => window.setTimeout(done, WAIT, null));
    const result = await Promise.race([direct(), slow]).catch((err) => {
      console.warn("[offline] saving directly failed", err);
      return null;
    });
    if (result?.ok) void alreadySaved(keep);
    if (result && (result.ok || !result.retry || !getLocal().view)) return result;
  }
  if (!getLocal().view) return { ok: false, error: NO_COPY };
  try {
    await keepChanges(keep);
    return { ok: true, data };
  } catch (err) {
    if (err instanceof UserError) return { ok: false, error: err.message };
    console.error(err);
    return { ok: false, error: "This phone couldn't keep that. It may be out of space." };
  }
}

/** For changes that alter a page made by the server: when they're only kept
 * here, redraw the page from the phone's copy so they show. */
async function saveAndShow<T>(direct: () => Promise<ActionResult<T>>, keep: Keep, data: T): Promise<ActionResult<T>> {
  const result = await save(direct, keep, data);
  if (result.ok && getLocal().local) showLocal();
  return result;
}

// --- Items -------------------------------------------------------------------

/** Upload a new photo, or put it aside until there's a connection. */
async function withPhoto(input: ItemInput, photo: File | null | undefined): Promise<ActionResult<ItemInput>> {
  if (!photo) return { ok: true, data: input };
  if (!getLocal().local && navigator.onLine) {
    try {
      return { ok: true, data: { ...input, imageUrl: await uploadPhoto(photo, AbortSignal.timeout(60_000)) } };
    } catch (err) {
      console.error(err);
      if (await reachable()) return { ok: false, error: "The photo didn't upload. Try again, or save without it." };
    }
  }
  if (!getLocal().view) return { ok: false, error: NO_COPY };
  try {
    return { ok: true, data: { ...input, imageUrl: await keepPhoto(photo) } };
  } catch (err) {
    console.error(err);
    return { ok: false, error: "This phone couldn't keep the photo. It may be out of space." };
  }
}

export async function createItem(input: ItemInput, photo?: File | null): Promise<ActionResult<{ id: string }>> {
  // Adding an item while looking at a collection puts it in that collection.
  const collection = readCookie("collection");
  const ready = await withPhoto({ ...input, collectionId: collection && collection !== "all" ? collection : undefined }, photo);
  if (!ready.ok) return ready;
  const item = { ...ready.data, id: crypto.randomUUID() };
  return save(isLocalPhoto(item.imageUrl) ? null : () => items.createItem(item), () => [{ name: "createItem", args: [item] }], { id: item.id });
}
export async function updateItem(id: string, input: ItemInput, photo?: File | null): Promise<ActionResult<{ id: string }>> {
  const ready = await withPhoto(input, photo);
  if (!ready.ok) return ready;
  return save(isLocalPhoto(ready.data.imageUrl) ? null : () => items.updateItem(id, ready.data), () => [{ name: "updateItem", args: [id, ready.data] }], { id });
}

export const deleteItem = (id: string) => save(() => items.deleteItem(id), () => [{ name: "deleteItem", args: [id] }], null);
export const setFavorite = (id: string, favorite: boolean) => saveAndShow(() => items.setFavorite(id, favorite), () => [{ name: "setFavorite", args: [id, favorite] }], null);
export const setAway = (ids: string[], away: Away | null) => saveAndShow(() => items.setAway(ids, away), () => [{ name: "setAway", args: [ids, away] }], null);

// --- Matches -----------------------------------------------------------------

export const setMatch = (itemId: string, otherId: string, tier: number) =>
  save(() => pairings.setMatch(itemId, otherId, tier), () => [{ name: "setMatch", args: [itemId, otherId, tier] }], null);
export const removeMatch = (itemId: string, otherId: string) =>
  save(() => pairings.removeMatch(itemId, otherId), () => [{ name: "removeMatch", args: [itemId, otherId] }], null);

// --- Outfits and collections -------------------------------------------------

export function createOutfit(input: OutfitInput) {
  const outfit = { ...input, id: crypto.randomUUID() };
  return save(() => outfits.createOutfit(outfit), () => [{ name: "createOutfit", args: [outfit] }], { id: outfit.id });
}
export const updateOutfit = (id: string, input: OutfitInput) => save(() => outfits.updateOutfit(id, input), () => [{ name: "updateOutfit", args: [id, input] }], { id });
export const deleteOutfit = (id: string) => save(() => outfits.deleteOutfit(id), () => [{ name: "deleteOutfit", args: [id] }], null);
export const planOutfit = (id: string, date: string) => save(() => outfits.planOutfit(id, date), () => [{ name: "planOutfit", args: [id, date] }], null);

export function createCollection(input: CollectionInput) {
  const collection = { ...input, id: crypto.randomUUID() };
  return save(() => collections.createCollection(collection), () => [{ name: "createCollection", args: [collection] }], { id: collection.id });
}
export const updateCollection = (id: string, input: CollectionInput) =>
  save(() => collections.updateCollection(id, input), () => [{ name: "updateCollection", args: [id, input] }], { id });
export const deleteCollection = (id: string) => save(() => collections.deleteCollection(id), () => [{ name: "deleteCollection", args: [id] }], null);

// --- The week ----------------------------------------------------------------

export const savePlan = (date: string, plan: PlanInput) => save(() => planner.savePlan(date, plan), () => [{ name: "savePlan", args: [date, plan] }], null);
export const clearPlan = (date: string) => save(() => planner.clearPlan(date), () => [{ name: "clearPlan", args: [date] }], null);
export const swapPlans = (from: string, to: string) => save(() => planner.swapPlans(from, to), (data) => swapAsChanges(data, from, to), null);
export const setWeekBlock = (date: string, itemId: string, blocked: boolean) =>
  save(() => planner.setWeekBlock(date, itemId, blocked), () => [{ name: "setWeekBlock", args: [date, itemId, blocked] }], null);
export function savePlanAsOutfit(date: string, name: string) {
  const id = crypto.randomUUID();
  return save(() => planner.savePlanAsOutfit(date, name, id), (data) => [planAsOutfit(data, date, name, id)], { id });
}

/** Plans for one week, loaded in the background while swiping. */
export async function loadWeekPlans(startKey: string): Promise<Record<string, DayPlan>> {
  const { local, view } = getLocal();
  if (view && (local || !navigator.onLine)) return plansForRange(view, startKey, 1);
  try {
    return await planner.loadWeekPlans(startKey);
  } catch (err) {
    if (view) return plansForRange(view, startKey, 1);
    throw err;
  }
}

export const deleteChatThread = (id: string) => save(() => stylist.deleteChatThread(id), () => [{ name: "deleteChatThread", args: [id] }], null);
