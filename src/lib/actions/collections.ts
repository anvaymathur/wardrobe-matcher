"use server";

import { claimId, ownedItemIds } from "@/lib/input";
import { prisma } from "@/lib/prisma";
import { change, type ActionResult } from "@/lib/result";
import { readCollection, UserError, type CollectionInput } from "@/lib/validate";

async function collectionData(userId: string, input: CollectionInput) {
  const { name } = readCollection(input);
  const itemIds = await ownedItemIds(userId, input.itemIds);
  if (itemIds.length === 0) throw new UserError("Pick at least one item");
  return { name, items: { create: itemIds.map((itemId) => ({ itemId })) } };
}

export async function createCollection(input: CollectionInput): Promise<ActionResult<{ id: string }>> {
  return change("Couldn't save the collection", async (userId) => {
    const data = await collectionData(userId, input);
    const { id, done } = await claimId(userId, input.id, (id) => prisma.collection.findUnique({ where: { id }, select: { userId: true } }));
    if (id && done) return { id };
    return prisma.collection.create({ data: { id, ...data, userId }, select: { id: true } });
  });
}

export async function updateCollection(id: string, input: CollectionInput): Promise<ActionResult<{ id: string }>> {
  return change("Couldn't save the collection", async (userId) => {
    const { name, items } = await collectionData(userId, input);
    const existing = await prisma.collection.findFirst({ where: { id: String(id), userId }, select: { id: true } });
    if (!existing) throw new UserError("That collection no longer exists");
    return prisma.collection.update({
      where: { id: existing.id },
      data: { name, items: { deleteMany: {}, ...items } },
      select: { id: true },
    });
  });
}

/** Delete a collection. Its items stay in the closet. */
export async function deleteCollection(id: string): Promise<ActionResult> {
  return change("Couldn't delete the collection", async (userId) => {
    await prisma.collection.deleteMany({ where: { id: String(id), userId } });
    return null;
  }, { refresh: false });
}
