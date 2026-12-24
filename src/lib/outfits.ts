import { cache } from "react";
import { requireUserId } from "@/lib/currentUser";
import { ITEM_SUMMARY } from "@/lib/items";
import { prisma } from "@/lib/prisma";
import { headToToe, type ItemSummary } from "@/lib/types";

export type Outfit = { id: string; name: string; notes: string | null; items: ItemSummary[] };

const OUTFIT = { id: true, name: true, notes: true, items: { select: { item: { select: ITEM_SUMMARY } } } } as const;

const toOutfit = ({ items, ...o }: Omit<Outfit, "items"> & { items: { item: ItemSummary }[] }): Outfit => ({
  ...o,
  items: headToToe(items.map((i) => i.item)),
});

/** All saved outfits, newest first. */
export async function getOutfits(): Promise<Outfit[]> {
  const rows = await prisma.outfit.findMany({
    where: { userId: await requireUserId() },
    orderBy: { createdAt: "desc" },
    select: OUTFIT,
  });
  return rows.map(toOutfit);
}

/** Read once per request: a page and its title both ask. */
export const getOutfit = cache(async (id: string): Promise<Outfit | null> => {
  const row = await prisma.outfit.findFirst({ where: { id, userId: await requireUserId() }, select: OUTFIT });
  return row && toOutfit(row);
});
