import { prisma } from "@/lib/prisma";
import { UserError } from "@/lib/result";

// Server Action arguments arrive from the browser, so their types are only a
// promise. These turn unknown input into something safe to use.

export function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function requireText(value: unknown, max: number, message: string): string {
  const text = cleanText(value, max);
  if (!text) throw new UserError(message);
  return text;
}

/** Narrow submitted ids to items the user owns, without duplicates. */
export async function ownedItemIds(userId: string, value: unknown): Promise<string[]> {
  const ids = Array.isArray(value) ? value.filter((id): id is string => typeof id === "string").slice(0, 500) : [];
  if (ids.length === 0) return [];
  const rows = await prisma.item.findMany({ where: { userId, id: { in: ids } }, select: { id: true } });
  return rows.map((r) => r.id);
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
