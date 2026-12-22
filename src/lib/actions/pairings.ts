"use server";

import { prisma } from "@/lib/prisma";
import { change, UserError, type ActionResult } from "@/lib/result";
import { isValidTier } from "@/lib/types";

/** A pair is stored once, with its two ids in sorted order. */
const pairKey = (a: string, b: string) => {
  const [itemAId, itemBId] = [String(a), String(b)].sort();
  return { itemAId, itemBId };
};

/** Match two items, or change how strong an existing match is. */
export async function setMatch(itemId: string, otherId: string, tier: number): Promise<ActionResult> {
  return change("Couldn't save the match", async (userId) => {
    if (!isValidTier(tier)) throw new UserError("Choose a strength from 1 to 3");
    const items = await prisma.item.findMany({
      where: { userId, id: { in: [String(itemId), String(otherId)] } },
      select: { category: true },
    });
    if (items.length !== 2) throw new UserError("One of those items no longer exists");
    if (items[0].category === items[1].category) {
      throw new UserError("Two items of the same type can't be matched");
    }
    const key = pairKey(itemId, otherId);
    await prisma.pairing.upsert({
      where: { itemAId_itemBId: key },
      create: { ...key, tier, userId },
      update: { tier },
    });
    return null;
  });
}

export async function removeMatch(itemId: string, otherId: string): Promise<ActionResult> {
  return change("Couldn't remove the match", async (userId) => {
    await prisma.pairing.deleteMany({ where: { userId, ...pairKey(itemId, otherId) } });
    return null;
  });
}
