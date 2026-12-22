"use server";

import { getCurrentUserId } from "@/lib/currentUser";
import { claimId, ownedItemIds } from "@/lib/input";
import { prisma } from "@/lib/prisma";
import { change, type ActionResult } from "@/lib/result";
import { deleteUnusedImage } from "@/lib/storage";
import { isAway, type Away } from "@/lib/types";
import { cleanText, isBlobUrl, readItem, UserError, type ItemInput } from "@/lib/validate";

function readPhoto(input: ItemInput): string | null {
  const url = cleanText(input.imageUrl, 2000);
  if (url && !isBlobUrl(url)) throw new UserError("That photo couldn't be attached");
  return url || null;
}

/** The photo is uploaded before the item is saved. If the item is refused, the
 * photo belongs to nothing, so clear it up. After a fault on our side it stays:
 * the phone will send the same item, with the same photo, again. */
async function orDiscardPhoto<T>(input: ItemInput, result: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  const saved = await result;
  const photo = cleanText(input?.imageUrl, 2000);
  if (!saved.ok && !saved.retry && isBlobUrl(photo) && (await getCurrentUserId())) await deleteUnusedImage(photo);
  return saved;
}

export async function createItem(input: ItemInput): Promise<ActionResult<{ id: string }>> {
  const result = change("Couldn't add the item", async (userId) => {
    const fields = readItem(input);
    const imagePath = readPhoto(input);
    const { id, done } = await claimId(userId, input.id, (id) => prisma.item.findUnique({ where: { id }, select: { userId: true } }));
    if (id && done) return { id };

    // Adding an item while looking at a collection puts it in that collection.
    const collection = input.collectionId
      ? await prisma.collection.findFirst({ where: { id: String(input.collectionId), userId }, select: { id: true } })
      : null;

    return prisma.item.create({
      data: {
        id,
        ...fields,
        imagePath,
        userId,
        collections: collection ? { create: { collectionId: collection.id } } : undefined,
      },
      select: { id: true },
    });
  });
  return orDiscardPhoto(input, result);
}

export async function updateItem(id: string, input: ItemInput): Promise<ActionResult<{ id: string }>> {
  const result = change("Couldn't save the changes", async (userId) => {
    const fields = readItem(input);
    const imageUrl = readPhoto(input);
    const existing = await prisma.item.findFirst({ where: { id: String(id), userId }, select: { id: true, imagePath: true } });
    if (!existing) throw new UserError("That item no longer exists");

    const imagePath = imageUrl ?? (input.removeImage ? null : existing.imagePath);
    await prisma.item.update({ where: { id: existing.id }, data: { ...fields, imagePath } });
    if (imagePath !== existing.imagePath) await deleteUnusedImage(existing.imagePath);
    return { id: existing.id };
  });
  return orDiscardPhoto(input, result);
}

export async function deleteItem(id: string): Promise<ActionResult> {
  return change("Couldn't delete the item", async (userId) => {
    const existing = await prisma.item.findFirst({ where: { id: String(id), userId }, select: { id: true, imagePath: true } });
    if (!existing) return null;
    // Its matches, outfit slots and planned days go with it (see schema).
    await prisma.item.delete({ where: { id: existing.id } });
    await deleteUnusedImage(existing.imagePath);
    return null;
  }, { refresh: false });
}

export async function setFavorite(id: string, favorite: boolean): Promise<ActionResult> {
  return change("Couldn't update favorites", async (userId) => {
    const { count } = await prisma.item.updateMany({
      where: { id: String(id), userId },
      data: { favorite: favorite === true },
    });
    if (count === 0) throw new UserError("That item no longer exists");
    return null;
  });
}

/** Mark items as in the wash or stored, or (null) back in the closet. */
export async function setAway(ids: string[], away: Away | null): Promise<ActionResult> {
  return change("Couldn't update that", async (userId) => {
    if (away !== null && !isAway(away)) throw new UserError("Choose the wash or storage");
    const owned = await ownedItemIds(userId, ids);
    if (owned.length === 0) throw new UserError("That item no longer exists");
    await prisma.item.updateMany({ where: { id: { in: owned } }, data: { away } });
    return null;
  });
}
