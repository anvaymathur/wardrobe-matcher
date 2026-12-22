import { requireUserId } from "@/lib/currentUser";
import { ITEM_SUMMARY } from "@/lib/items";
import { prisma } from "@/lib/prisma";
import type { ItemSummary } from "@/lib/types";

/** Every match as {itemAId, itemBId, tier}. Each pair is stored once. */
export async function getAllPairings() {
  return prisma.pairing.findMany({
    where: { userId: await requireUserId() },
    select: { itemAId: true, itemBId: true, tier: true },
  });
}

/** itemId → ids it's matched with, for highlighting in the pickers. */
export async function getMatchMap(): Promise<Record<string, string[]>> {
  const map: Record<string, string[]> = {};
  for (const { itemAId, itemBId } of await getAllPairings()) {
    (map[itemAId] ??= []).push(itemBId);
    (map[itemBId] ??= []).push(itemAId);
  }
  return map;
}

/** The items one item can be matched with (every other type), plus the tier of
 * the ones it already is. */
export async function getMatchEditorData(item: {
  id: string;
  category: string;
}): Promise<{ others: ItemSummary[]; matched: Record<string, number> }> {
  const userId = await requireUserId();
  const [others, pairings] = await Promise.all([
    prisma.item.findMany({
      where: { userId, category: { not: item.category } },
      orderBy: { name: "asc" },
      select: ITEM_SUMMARY,
    }),
    prisma.pairing.findMany({
      where: { userId, OR: [{ itemAId: item.id }, { itemBId: item.id }] },
      select: { itemAId: true, itemBId: true, tier: true },
    }),
  ]);
  const matched = Object.fromEntries(
    pairings.map((p) => [p.itemAId === item.id ? p.itemBId : p.itemAId, p.tier]),
  );
  return { others, matched };
}

/** An item's matches, best first. Used by the parked /builder page. */
export async function getPairingsForItem(itemId: string) {
  const pairings = await prisma.pairing.findMany({
    where: { userId: await requireUserId(), OR: [{ itemAId: itemId }, { itemBId: itemId }] },
    select: { id: true, tier: true, itemAId: true, itemA: { select: ITEM_SUMMARY }, itemB: { select: ITEM_SUMMARY } },
    orderBy: { tier: "asc" },
  });
  return pairings.map((p) => ({ pairingId: p.id, tier: p.tier, item: p.itemAId === itemId ? p.itemB : p.itemA }));
}
