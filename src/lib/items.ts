import { cache } from "react";
import { requireUserId } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import type { ItemSummary } from "@/lib/types";

export const ITEM_SUMMARY = { id: true, name: true, imagePath: true, category: true, subtype: true, color: true, away: true } as const;

export type ClosetItem = ItemSummary & {
  away: string | null;
  color: string | null;
  favorite: boolean;
  matchCount: number;
  collectionIds: string[];
};

/** The whole closet, newest first. The closet page filters it in the browser. */
export async function getClosetItems(): Promise<ClosetItem[]> {
  const rows = await prisma.item.findMany({
    where: { userId: await requireUserId() },
    orderBy: { createdAt: "desc" },
    select: {
      ...ITEM_SUMMARY,
      favorite: true,
      collections: { select: { collectionId: true } },
      _count: { select: { pairingsA: true, pairingsB: true } },
    },
  });
  return rows.map(({ collections, _count, ...item }) => ({
    ...item,
    matchCount: _count.pairingsA + _count.pairingsB,
    collectionIds: collections.map((c) => c.collectionId),
  }));
}

/** Items for a picker, optionally limited to one collection. */
export async function getItems({ collectionId }: { collectionId?: string | null } = {}): Promise<ItemSummary[]> {
  return prisma.item.findMany({
    where: {
      userId: await requireUserId(),
      collections: collectionId ? { some: { collectionId } } : undefined,
    },
    orderBy: { createdAt: "desc" },
    select: ITEM_SUMMARY,
  });
}

/** Read once per request: a page and its title both ask. */
export const getItem = cache(async (id: string) => prisma.item.findFirst({ where: { id, userId: await requireUserId() } }));

/** Where an item gets used: saved outfits, and the days it's planned on. */
export async function getItemUsage(id: string) {
  const userId = await requireUserId();
  const [outfits, days] = await Promise.all([
    prisma.outfit.findMany({
      where: { userId, items: { some: { itemId: id } } },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true },
    }),
    prisma.plannedDay.findMany({
      where: { userId, items: { some: { itemId: id } } },
      orderBy: { date: "desc" },
      select: { date: true },
    }),
  ]);
  return { outfits, dates: days.map((d) => d.date) };
}
