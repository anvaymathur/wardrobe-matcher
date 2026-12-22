import { describe, expect, it } from "vitest";
import { createItem, deleteItem, setAway, setFavorite, updateItem, type ItemInput } from "@/lib/actions/items";
import { getClosetItems, getItems, getItemUsage } from "@/lib/items";
import { prisma } from "@/lib/prisma";
import { blob, cookieStore, setCurrentUser, USER_A, USER_B } from "./setup";

const BLOB_URL = "https://abc123.public.blob.vercel-storage.com/items/shirt-x1y2.jpg";
const OLD_URL = "https://abc123.public.blob.vercel-storage.com/items/old-z9.jpg";
const tee: ItemInput = { name: "Tee", category: "TOP", subtype: "t-shirt" };
const seed = (data: Partial<{ id: string; name: string; category: string; userId: string; imagePath: string }> = {}) =>
  prisma.item.create({ data: { ...tee, userId: USER_A, ...data } });

describe("creating items", () => {
  it("saves cleaned fields for the current user", async () => {
    setCurrentUser(USER_B);
    const result = await createItem({ ...tee, name: "  Tee ", color: " ", sourceUrl: "https://shop.com/tee", imageUrl: BLOB_URL });
    expect(result.ok).toBe(true);
    expect(await prisma.item.findFirst()).toMatchObject({
      name: "Tee", color: null, sourceUrl: "https://shop.com/tee", imagePath: BLOB_URL, userId: USER_B,
    });
  });

  it("explains what's wrong and saves nothing", async () => {
    const bad: [Partial<ItemInput>, string][] = [
      [{ name: " " }, "Give the item a name"],
      [{ category: "HATS" }, "Choose a category"],
      [{ sourceUrl: "javascript:alert(1)" }, "The product link needs to be a web address (https://…)"],
      [{ imageUrl: "https://evil.example.com/x.jpg" }, "That photo couldn't be attached"],
    ];
    for (const [change, error] of bad) expect(await createItem({ ...tee, ...change })).toEqual({ ok: false, error });
    expect(await prisma.item.count()).toBe(0);
  });

  it("joins the active collection, but only one the user owns", async () => {
    const mine = await prisma.collection.create({ data: { name: "Trip", userId: USER_A } });
    const theirs = await prisma.collection.create({ data: { name: "Theirs", userId: USER_B } });

    cookieStore.set("collection", mine.id);
    await createItem({ ...tee, name: "Packed" });
    cookieStore.set("collection", theirs.id);
    await createItem({ ...tee, name: "Loose" });

    expect((await getItems({ collectionId: mine.id })).map((i) => i.name)).toEqual(["Packed"]);
    expect(await prisma.collectionItem.count({ where: { collectionId: theirs.id } })).toBe(0);
  });
});

describe("photos", () => {
  it("keeps the photo on an ordinary edit", async () => {
    const { id } = await seed({ imagePath: OLD_URL });
    await updateItem(id, { ...tee, name: "Renamed" });
    expect(await prisma.item.findUnique({ where: { id } })).toMatchObject({ name: "Renamed", imagePath: OLD_URL });
    expect(blob.del).not.toHaveBeenCalled();
  });

  it("replaces or removes the photo, then deletes the old file", async () => {
    const { id } = await seed({ imagePath: OLD_URL });
    await updateItem(id, { ...tee, imageUrl: BLOB_URL });
    expect(blob.del).toHaveBeenLastCalledWith(OLD_URL);
    await updateItem(id, { ...tee, removeImage: true });
    expect(blob.del).toHaveBeenLastCalledWith(BLOB_URL);
    expect((await prisma.item.findUnique({ where: { id } }))?.imagePath).toBeNull();
  });

  it("never deletes a file another item still uses", async () => {
    const { id } = await seed({ imagePath: OLD_URL });
    await seed({ imagePath: OLD_URL, userId: USER_B });
    await deleteItem(id);
    expect(blob.del).not.toHaveBeenCalled();
  });

  it("clears up the new file, never the old one, when saving fails", async () => {
    const { id } = await seed({ imagePath: OLD_URL });
    expect((await updateItem(id, { ...tee, name: "", imageUrl: BLOB_URL })).ok).toBe(false);
    expect(blob.del.mock.calls).toEqual([[BLOB_URL]]);

    blob.del.mockClear();
    // An address already in use is somebody's photo, so it stays.
    expect((await createItem({ ...tee, name: "", imageUrl: OLD_URL })).ok).toBe(false);
    setCurrentUser(null);
    await createItem({ ...tee, imageUrl: BLOB_URL });
    expect(blob.del).not.toHaveBeenCalled();
  });
});

describe("reading items", () => {
  it("only returns the current user's, with match counts and collections", async () => {
    await seed({ id: "t1" });
    await seed({ id: "b1", category: "BOTTOM" });
    await seed({ id: "x", userId: USER_B });
    await prisma.pairing.create({ data: { itemAId: "b1", itemBId: "t1", tier: 1, userId: USER_A } });
    const trip = await prisma.collection.create({ data: { name: "Trip", userId: USER_A, items: { create: { itemId: "t1" } } } });

    const closet = await getClosetItems();
    expect(closet.map((i) => i.id).sort()).toEqual(["b1", "t1"]);
    expect(closet.find((i) => i.id === "t1")).toMatchObject({ matchCount: 1, collectionIds: [trip.id] });
  });

  it("lists the outfits and days an item is used in", async () => {
    const { id } = await seed();
    await prisma.outfit.create({ data: { name: "Friday", userId: USER_A, items: { create: { itemId: id } } } });
    await prisma.plannedDay.create({ data: { date: "2026-09-07", userId: USER_A, items: { create: { itemId: id } } } });
    const usage = await getItemUsage(id);
    expect(usage.outfits.map((o) => o.name)).toEqual(["Friday"]);
    expect(usage.dates).toEqual(["2026-09-07"]);
  });
});

describe("in the wash and stored", () => {
  it("marks several at once, and only the user's own", async () => {
    const mine = await seed();
    const theirs = await seed({ userId: USER_B });
    expect((await setAway([mine.id, theirs.id], "WASH")).ok).toBe(true);
    const rows = await prisma.item.findMany({ select: { id: true, away: true } });
    expect(rows.find((r) => r.id === mine.id)?.away).toBe("WASH");
    expect(rows.find((r) => r.id === theirs.id)?.away).toBeNull();
    await setAway([mine.id], null);
    expect((await getClosetItems())[0].away).toBeNull();
    expect((await setAway([mine.id], "MOON" as never)).ok).toBe(false);
  });
});

describe("other people's items", () => {
  it("can't be edited, favorited or deleted", async () => {
    const { id } = await seed({ userId: USER_B, name: "Theirs" });
    expect((await updateItem(id, tee)).ok).toBe(false);
    expect((await setFavorite(id, true)).ok).toBe(false);
    await deleteItem(id);
    expect(await prisma.item.findUnique({ where: { id } })).toMatchObject({ name: "Theirs", favorite: false });
  });

  it("nothing works when signed out", async () => {
    setCurrentUser(null);
    expect((await createItem(tee)).ok).toBe(false);
    await expect(getClosetItems()).rejects.toThrow("Not authenticated");
  });
});
