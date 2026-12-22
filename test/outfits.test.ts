import { beforeEach, describe, expect, it } from "vitest";
import { createCollection, deleteCollection, updateCollection } from "@/lib/actions/collections";
import { createOutfit, deleteOutfit, planOutfit, updateOutfit } from "@/lib/actions/outfits";
import { savePlan } from "@/lib/actions/planner";
import { getActiveCollection, getCollection } from "@/lib/collections";
import { getOutfit, getOutfits } from "@/lib/outfits";
import { getPlansForRange } from "@/lib/planner";
import { prisma } from "@/lib/prisma";
import { cookieStore, setCurrentUser, USER_A, USER_B } from "./setup";

beforeEach(async () => {
  await prisma.item.createMany({
    data: [
      { id: "top", name: "Tee", category: "TOP", subtype: "tee", userId: USER_A },
      { id: "bot", name: "Jeans", category: "BOTTOM", subtype: "jeans", userId: USER_A },
      { id: "theirs", name: "Shorts", category: "BOTTOM", subtype: "shorts", userId: USER_B },
    ],
  });
});

async function make(itemIds = ["bot", "top"]) {
  const result = await createOutfit({ name: "Friday", notes: "dinner", itemIds });
  if (!result.ok) throw new Error(result.error);
  return result.data.id;
}

describe("outfits", () => {
  it("saves owned items only, shown head to toe", async () => {
    const id = await make(["bot", "top", "theirs"]);
    expect(await getOutfit(id)).toMatchObject({ name: "Friday", notes: "dinner", items: [{ id: "top" }, { id: "bot" }] });
  });

  it("replaces name, notes and items on edit", async () => {
    const id = await make();
    await updateOutfit(id, { name: "Saturday", notes: "", itemIds: ["top"] });
    expect(await getOutfit(id)).toMatchObject({ name: "Saturday", notes: null, items: [{ id: "top" }] });
  });

  it("needs a name and an item, and a rejected edit changes nothing", async () => {
    const id = await make();
    expect((await updateOutfit(id, { name: "", itemIds: ["top"] })).ok).toBe(false);
    expect((await updateOutfit(id, { name: "X", itemIds: ["theirs"] })).ok).toBe(false);
    expect((await getOutfit(id))?.items).toHaveLength(2);
  });

  it("plans an outfit on a day, keeping the day's note", async () => {
    const id = await make();
    await savePlan("2026-09-08", { itemIds: ["bot"], note: "interview" });
    expect((await planOutfit(id, "2026-09-08")).ok).toBe(true);
    const plan = (await getPlansForRange("2026-09-07", 1))["2026-09-08"];
    expect(plan.note).toBe("interview");
    expect(plan.items.map((i) => i.id).sort()).toEqual(["bot", "top"]);
    expect((await planOutfit(id, "2026-02-31")).ok).toBe(false);
  });

  it("is private to its owner", async () => {
    const id = await make();
    setCurrentUser(USER_B);
    expect(await getOutfits()).toEqual([]);
    expect((await updateOutfit(id, { name: "Mine now", itemIds: ["theirs"] })).ok).toBe(false);
    expect((await planOutfit(id, "2026-09-08")).ok).toBe(false);
    await deleteOutfit(id);
    expect(await prisma.outfit.count()).toBe(1);
  });
});

describe("collections", () => {
  it("limits the closet to its items while it's chosen, and leaves them when deleted", async () => {
    const created = await createCollection({ name: "Trip", itemIds: ["top", "theirs"] });
    if (!created.ok) throw new Error(created.error);
    cookieStore.set("collection", created.data.id); // the browser does this
    expect(await getActiveCollection()).toEqual({ id: created.data.id, name: "Trip" });
    expect((await getCollection(created.data.id))?.itemIds).toEqual(["top"]);

    await updateCollection(created.data.id, { name: "Japan", itemIds: ["bot"] });
    expect(await getCollection(created.data.id)).toMatchObject({ name: "Japan", itemIds: ["bot"] });

    await deleteCollection(created.data.id);
    expect(await getActiveCollection()).toBeNull();
    expect(await prisma.item.count({ where: { userId: USER_A } })).toBe(2);
  });
});
