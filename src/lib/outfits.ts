import { requireUserId } from "@/lib/currentUser";
import { ITEM_SUMMARY } from "@/lib/items";
import { prisma } from "@/lib/prisma";
import { CATEGORIES, type ItemSummary } from "@/lib/types";

export type Outfit = { id: string; name: string; notes: string | null; items: ItemSummary[] };

const OUTFIT = { id: true, name: true, notes: true, items: { select: { item: { select: ITEM_SUMMARY } } } } as const;

const rank = (item: ItemSummary) => (CATEGORIES as readonly string[]).indexOf(item.category);
const toOutfit = ({ items, ...o }: Omit<Outfit, "items"> & { items: { item: ItemSummary }[] }): Outfit => ({
  ...o,
  items: items.map((i) => i.item).sort((a, b) => rank(a) - rank(b)),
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

export async function getOutfit(id: string): Promise<Outfit | null> {
  const row = await prisma.outfit.findFirst({ where: { id, userId: await requireUserId() }, select: OUTFIT });
  return row && toOutfit(row);
}
