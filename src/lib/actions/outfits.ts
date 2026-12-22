"use server";

import { claimId, ownedItemIds } from "@/lib/input";
import { prisma } from "@/lib/prisma";
import { change, type ActionResult } from "@/lib/result";
import { readOutfit, UserError, type OutfitInput } from "@/lib/validate";
import { isValidKey } from "@/lib/weekDates";

async function outfitData(userId: string, input: OutfitInput) {
  const fields = readOutfit(input);
  const itemIds = await ownedItemIds(userId, input.itemIds);
  if (itemIds.length === 0) throw new UserError("Pick at least one item");
  return { ...fields, items: { create: itemIds.map((itemId) => ({ itemId })) } };
}

export async function createOutfit(input: OutfitInput): Promise<ActionResult<{ id: string }>> {
  return change("Couldn't save the outfit", async (userId) => {
    const data = await outfitData(userId, input);
    const { id, done } = await claimId(userId, input.id, (id) => prisma.outfit.findUnique({ where: { id }, select: { userId: true } }));
    if (id && done) return { id };
    return prisma.outfit.create({ data: { id, ...data, userId }, select: { id: true } });
  });
}

export async function updateOutfit(id: string, input: OutfitInput): Promise<ActionResult<{ id: string }>> {
  return change("Couldn't save the outfit", async (userId) => {
    const { items, ...fields } = await outfitData(userId, input);
    const existing = await prisma.outfit.findFirst({ where: { id: String(id), userId }, select: { id: true } });
    if (!existing) throw new UserError("That outfit no longer exists");
    // One nested write, so the items can't be cleared without being replaced.
    return prisma.outfit.update({
      where: { id: existing.id },
      data: { ...fields, items: { deleteMany: {}, ...items } },
      select: { id: true },
    });
  });
}

export async function deleteOutfit(id: string): Promise<ActionResult> {
  return change("Couldn't delete the outfit", async (userId) => {
    await prisma.outfit.deleteMany({ where: { id: String(id), userId } });
    return null;
  }, { refresh: false });
}

/** Wear a saved outfit on a date, replacing the items planned there. The day's
 * note is kept. */
export async function planOutfit(id: string, date: string): Promise<ActionResult> {
  return change("Couldn't plan the outfit", async (userId) => {
    if (!isValidKey(date)) throw new UserError("Choose a day");
    const outfit = await prisma.outfit.findFirst({
      where: { id: String(id), userId },
      select: { items: { select: { itemId: true } } },
    });
    if (!outfit) throw new UserError("That outfit no longer exists");
    const create = outfit.items.map(({ itemId }) => ({ itemId }));
    await prisma.plannedDay.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, items: { create } },
      update: { items: { deleteMany: {}, create } },
    });
    return null;
  });
}
