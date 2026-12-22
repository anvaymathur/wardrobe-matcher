"use server";

import { cleanText, ownedItemIds, requireText } from "@/lib/input";
import { prisma } from "@/lib/prisma";
import { change, UserError, type ActionResult } from "@/lib/result";
import { isValidKey } from "@/lib/weekDates";

export type OutfitInput = { name: string; notes?: string; itemIds: string[] };

async function readOutfit(userId: string, input: OutfitInput) {
  const name = requireText(input?.name, 80, "Give the outfit a name");
  const itemIds = await ownedItemIds(userId, input.itemIds);
  if (itemIds.length === 0) throw new UserError("Pick at least one item");
  return { name, notes: cleanText(input.notes, 500) || null, items: { create: itemIds.map((itemId) => ({ itemId })) } };
}

export async function createOutfit(input: OutfitInput): Promise<ActionResult<{ id: string }>> {
  return change("Couldn't save the outfit", async (userId) =>
    prisma.outfit.create({ data: { ...(await readOutfit(userId, input)), userId }, select: { id: true } }),
  );
}

export async function updateOutfit(id: string, input: OutfitInput): Promise<ActionResult<{ id: string }>> {
  return change("Couldn't save the outfit", async (userId) => {
    const { items, ...fields } = await readOutfit(userId, input);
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
