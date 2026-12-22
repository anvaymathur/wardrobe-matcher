import { readProductLink } from "@/lib/links";
import { isCategory } from "@/lib/types";
import { isValidKey } from "@/lib/weekDates";

// The rules for what can be saved. The server checks everything with these, and
// so does the phone when it saves something without a connection, so a change
// accepted offline isn't refused later. Keep this file free of server imports.

/** An error whose message is written for the person using the app. */
export class UserError extends Error {}

export type ItemInput = {
  /** Chosen by the browser, so sending the same new item twice adds it once. */
  id?: string;
  name: string;
  category: string;
  subtype: string;
  color?: string;
  notes?: string;
  sourceUrl?: string;
  /** A photo just uploaded to Blob. Leave out to keep the current one. */
  imageUrl?: string;
  /** Take the current photo off the item. */
  removeImage?: boolean;
  /** Put a new item in this collection. */
  collectionId?: string;
};
export type OutfitInput = { id?: string; name: string; notes?: string; itemIds: string[] };
export type CollectionInput = { id?: string; name: string; itemIds: string[] };
export type PlanInput = { itemIds: string[]; note?: string };

export function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function requireText(value: unknown, max: number, message: string): string {
  const text = cleanText(value, max);
  if (!text) throw new UserError(message);
  return text;
}

export function requireDate(value: unknown): string {
  if (!isValidKey(value)) throw new UserError("That isn't a valid day");
  return value;
}

/** Submitted ids as a clean list: text only, no repeats, a sane number. */
export function cleanIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string"))].slice(0, 500);
}

/** Item photos are uploaded to Blob by the browser; only accept a URL that
 * points there, so an item can't be made to load an arbitrary address. */
export function isBlobUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}

export function readItem(input: ItemInput) {
  const name = requireText(input?.name, 120, "Give the item a name");
  const category = input.category;
  if (!isCategory(category)) throw new UserError("Choose a category");
  const subtype = requireText(input.subtype, 60, "Say what type it is, like “jeans”");
  const sourceUrl = readProductLink(cleanText(input.sourceUrl, 2000));
  if (sourceUrl === false) throw new UserError("The product link needs to be a web address (https://…)");
  return { name, category, subtype, color: cleanText(input.color, 60) || null, notes: cleanText(input.notes, 1000) || null, sourceUrl };
}

export const readOutfit = (input: OutfitInput) => ({
  name: requireText(input?.name, 80, "Give the outfit a name"),
  notes: cleanText(input.notes, 500) || null,
});

export const readCollection = (input: CollectionInput) => ({ name: requireText(input?.name, 60, "Give the collection a name") });

export const readNote = (plan: PlanInput) => cleanText(plan?.note, 280) || null;

/** A pair is stored once, with its two ids in sorted order. */
export const pairKey = (a: string, b: string) => {
  const [itemAId, itemBId] = [String(a), String(b)].sort();
  return { itemAId, itemBId };
};
