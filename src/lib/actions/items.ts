"use server";

import { cookies } from "next/headers";
import { getCurrentUserId } from "@/lib/currentUser";
import { cleanText, isBlobUrl, ownedItemIds, requireText } from "@/lib/input";
import { readProductLink } from "@/lib/links";
import { prisma } from "@/lib/prisma";
import { change, UserError, type ActionResult } from "@/lib/result";
import { deleteUnusedImage } from "@/lib/storage";
import { isAway, isCategory, type Away } from "@/lib/types";

export type ItemInput = {
  name: string;
  category: string;
  subtype: string;
  color?: string;
  notes?: string;
  sourceUrl?: string;
  /** A photo just uploaded to Blob. Leave out to keep the current one. */
  imageUrl?: string;
  /** Take the current photo off the item. */
  removeImage?: boolean;
};

function readItem(input: ItemInput) {
  const name = requireText(input?.name, 120, "Give the item a name");
  const category = input.category;
  if (!isCategory(category)) throw new UserError("Choose a category");
  const subtype = requireText(input.subtype, 60, "Say what type it is, like “jeans”");

  const sourceUrl = readProductLink(cleanText(input.sourceUrl, 2000));
  if (sourceUrl === false) throw new UserError("The product link needs to be a web address (https://…)");

  const imageUrl = cleanText(input.imageUrl, 2000) || null;
  if (imageUrl && !isBlobUrl(imageUrl)) throw new UserError("That photo couldn't be attached");

  return {
    fields: {
      name,
      category,
      subtype,
      color: cleanText(input.color, 60) || null,
      notes: cleanText(input.notes, 1000) || null,
      sourceUrl,
    },
    imageUrl,
  };
}

/** The photo is uploaded before the item is saved. If saving then fails, the
 * photo belongs to nothing, so clear it up; trying again uploads it afresh. */
async function orDiscardPhoto<T>(input: ItemInput, result: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  const saved = await result;
  const photo = cleanText(input?.imageUrl, 2000);
  if (!saved.ok && isBlobUrl(photo) && (await getCurrentUserId())) await deleteUnusedImage(photo);
  return saved;
}

export async function createItem(input: ItemInput): Promise<ActionResult<{ id: string }>> {
  const result = change("Couldn't add the item", async (userId) => {
    const { fields, imageUrl } = readItem(input);

    // Adding an item while looking at a collection puts it in that collection.
    const activeId = (await cookies()).get("collection")?.value;
    const collection = activeId
      ? await prisma.collection.findFirst({ where: { id: activeId, userId }, select: { id: true } })
      : null;

    return prisma.item.create({
      data: {
        ...fields,
        imagePath: imageUrl,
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
    const { fields, imageUrl } = readItem(input);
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
