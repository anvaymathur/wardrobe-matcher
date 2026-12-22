"use server";

import { cookies } from "next/headers";
import { ownedItemIds, requireText } from "@/lib/input";
import { prisma } from "@/lib/prisma";
import { change, UserError, type ActionResult } from "@/lib/result";

const ACTIVE_COOKIE = "collection";

export type CollectionInput = { name: string; itemIds: string[] };

async function readCollection(userId: string, input: CollectionInput) {
  const name = requireText(input?.name, 60, "Give the collection a name");
  const itemIds = await ownedItemIds(userId, input.itemIds);
  if (itemIds.length === 0) throw new UserError("Pick at least one item");
  return { name, items: { create: itemIds.map((itemId) => ({ itemId })) } };
}

/** Create a collection and switch the closet to it. */
export async function createCollection(input: CollectionInput): Promise<ActionResult<{ id: string }>> {
  return change("Couldn't save the collection", async (userId) => {
    const collection = await prisma.collection.create({
      data: { ...(await readCollection(userId, input)), userId },
      select: { id: true },
    });
    (await cookies()).set(ACTIVE_COOKIE, collection.id, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return collection;
  });
}

export async function updateCollection(id: string, input: CollectionInput): Promise<ActionResult<{ id: string }>> {
  return change("Couldn't save the collection", async (userId) => {
    const { name, items } = await readCollection(userId, input);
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
    const jar = await cookies();
    if (jar.get(ACTIVE_COOKIE)?.value === id) jar.delete(ACTIVE_COOKIE);
    return null;
  }, { refresh: false });
}
