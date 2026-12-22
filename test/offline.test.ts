import { readdirSync, readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { GET, POST } from "@/app/api/sync/route";
import { swapPlans } from "@/lib/actions/planner";
import { getCollections } from "@/lib/collections";
import { getClosetItems, getItems, getItemUsage } from "@/lib/items";
import { assetsIn } from "@/lib/offline/assets";
import { applyChange, planAsOutfit, subjectOf, swapAsChanges, type Change } from "@/lib/offline/changes";
import * as local from "@/lib/offline/queries";
import { readSnapshot } from "@/lib/offline/readSnapshot";
import type { Snapshot } from "@/lib/offline/snapshot";
import { getOutfit, getOutfits } from "@/lib/outfits";
import { getMatchEditorData, getMatchMap } from "@/lib/pairings";
import { getPlansForRange, getWears, getWeekBlocks } from "@/lib/planner";
import { prisma } from "@/lib/prisma";
import { setCurrentUser, USER_A, USER_B } from "./setup";

const AT = "2026-12-22T12:00:00.000Z";
const PHOTO = "https://abc123.public.blob.vercel-storage.com/items/shirt.jpg";
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const send = (changes: Change[], userId = USER_A) =>
  POST(new Request("http://test/api/sync", { method: "POST", body: JSON.stringify({ userId, changes: changes.map((c, i) => ({ id: String(i), ...c })) }) }));
const mine = async () => (await readSnapshot(USER_A))!;

/** Order inside a list, and when things were made, don't have to agree. */
function comparable(data: Snapshot) {
  const tidy = (rows: object[]) =>
    rows
      .map((row) => ({ ...row, createdAt: undefined, itemIds: "itemIds" in row ? [...(row.itemIds as string[])].sort() : undefined }))
      .map((row) => JSON.stringify(row, Object.keys(row).sort()))
      .sort();
  const { items, pairings, outfits, collections, plans, blocks, threads } = data;
  return { items: tidy(items), pairings: tidy(pairings), outfits: tidy(outfits), collections: tidy(collections), plans: tidy(plans), blocks: tidy(blocks), threads: threads.map((t) => t.id) };
}

beforeEach(async () => {
  const item = (id: string, category: string, minute: number) => ({ id, name: `The ${id}`, category, subtype: "thing", userId: USER_A, createdAt: new Date(Date.UTC(2026, 0, 1, 0, minute)) });
  await prisma.item.createMany({ data: [item("tee", "TOP", 1), item("shirt", "TOP", 2), item("jeans", "BOTTOM", 3), item("boots", "SHOES", 4), { ...item("theirs", "TOP", 5), userId: USER_B }] });
  await prisma.pairing.create({ data: { itemAId: "jeans", itemBId: "tee", tier: 1, userId: USER_A } });
  await prisma.outfit.create({ data: { id: "o1", name: "Friday", notes: "Roll sleeves", userId: USER_A, items: { create: [{ itemId: "tee" }, { itemId: "jeans" }] } } });
  await prisma.collection.create({ data: { id: "c1", name: "Trip", userId: USER_A, items: { create: [{ itemId: "tee" }, { itemId: "boots" }] } } });
  await prisma.plannedDay.create({ data: { date: "2026-12-22", note: "Dinner", userId: USER_A, items: { create: [{ itemId: "tee" }, { itemId: "jeans" }] } } });
  await prisma.plannedDay.create({ data: { date: "2026-12-24", userId: USER_A, items: { create: [{ itemId: "shirt" }] } } });
  await prisma.plannedWeekBlock.create({ data: { week: "2026-12-21", itemId: "tee", userId: USER_A } });
  await prisma.chatThread.create({ data: { id: "t1", title: "Hello", userId: USER_A } });
});

describe("a change made offline", () => {
  const tee = { name: " New tee ", category: "TOP", subtype: "t-shirt", color: "", sourceUrl: "https://shop.com/x" };
  const changes: [string, Change][] = [
    ["adds an item", { name: "createItem", args: [{ ...tee, id: uuid(1), imageUrl: PHOTO, collectionId: "c1" }] }],
    ["adds an item to a collection that's gone", { name: "createItem", args: [{ ...tee, id: uuid(1), collectionId: "gone" }] }],
    ["edits an item", { name: "updateItem", args: ["tee", { ...tee, notes: "Soft" }] }],
    ["swaps a photo", { name: "updateItem", args: ["tee", { ...tee, imageUrl: PHOTO }] }],
    ["deletes an item everywhere it's used", { name: "deleteItem", args: ["tee"] }],
    ["deletes an item that's gone", { name: "deleteItem", args: ["gone"] }],
    ["favorites", { name: "setFavorite", args: ["tee", true] }],
    ["washes, ignoring other people's", { name: "setAway", args: [["tee", "theirs", "tee"], "WASH"] }],
    ["matches", { name: "setMatch", args: ["shirt", "jeans", 2] }],
    ["changes a match, given either way round", { name: "setMatch", args: ["tee", "jeans", 3] }],
    ["unmatches", { name: "removeMatch", args: ["tee", "jeans"] }],
    ["saves an outfit", { name: "createOutfit", args: [{ id: uuid(2), name: "New", notes: " ", itemIds: ["shirt", "jeans", "theirs"] }] }],
    ["edits an outfit", { name: "updateOutfit", args: ["o1", { name: "Renamed", itemIds: ["boots"] }] }],
    ["deletes an outfit", { name: "deleteOutfit", args: ["o1"] }],
    ["plans an outfit, keeping the note", { name: "planOutfit", args: ["o1", "2026-12-22"] }],
    ["plans an outfit on an empty day", { name: "planOutfit", args: ["o1", "2026-12-25"] }],
    ["makes a collection", { name: "createCollection", args: [{ id: uuid(3), name: "Work", itemIds: ["shirt"] }] }],
    ["edits a collection", { name: "updateCollection", args: ["c1", { name: "Trip 2", itemIds: ["jeans"] }] }],
    ["deletes a collection", { name: "deleteCollection", args: ["c1"] }],
    ["plans a day", { name: "savePlan", args: ["2026-12-23", { itemIds: ["boots"], note: " Rain " }] }],
    ["replaces a day", { name: "savePlan", args: ["2026-12-22", { itemIds: ["boots"] }] }],
    ["empties a day", { name: "savePlan", args: ["2026-12-22", { itemIds: [], note: " " }] }],
    ["clears a day", { name: "clearPlan", args: ["2026-12-24"] }],
    ["marks don't repeat", { name: "setWeekBlock", args: ["2026-12-24", "jeans", true] }],
    ["unmarks don't repeat", { name: "setWeekBlock", args: ["2026-12-24", "tee", false] }],
    ["deletes a chat", { name: "deleteChatThread", args: ["t1"] }],
  ];

  it.each(changes)("%s just as the server does, even if it's sent twice", async (_, change) => {
    const expected = comparable(applyChange(await mine(), change, AT));
    for (let i = 0; i < 2; i++) {
      expect(await (await send([change])).json()).toEqual([{ id: "0" }]);
      expect(comparable(await mine())).toEqual(expected);
    }
    // Applying it again to the phone's copy changes nothing either.
    const once = applyChange(await mine(), change, AT);
    expect(comparable(once)).toEqual(expected);
  });

  const refused: [string, Change][] = [
    ["no name", { name: "createItem", args: [{ ...tee, id: uuid(1), name: " " }] }],
    ["an unsafe link", { name: "updateItem", args: ["tee", { ...tee, sourceUrl: "javascript:alert(1)" }] }],
    ["an item that's gone", { name: "updateItem", args: ["gone", tee] }],
    ["someone else's item", { name: "setFavorite", args: ["theirs", true] }],
    ["washing nothing", { name: "setAway", args: [["theirs"], "WASH"] }],
    ["two of a kind", { name: "setMatch", args: ["tee", "shirt", 1] }],
    ["a match with nothing", { name: "setMatch", args: ["tee", "gone", 1] }],
    ["a made-up strength", { name: "setMatch", args: ["tee", "jeans", 9] }],
    ["an empty outfit", { name: "createOutfit", args: [{ id: uuid(2), name: "Empty", itemIds: ["theirs"] }] }],
    ["an outfit that's gone", { name: "planOutfit", args: ["gone", "2026-12-22"] }],
    ["a collection that's gone", { name: "updateCollection", args: ["gone", { name: "x", itemIds: ["tee"] }] }],
    ["an impossible day", { name: "savePlan", args: ["2026-02-31", { itemIds: ["tee"] }] }],
  ];
  it.each(refused)("is refused with the same words: %s", async (_, change) => {
    const before = await mine();
    const [result] = await (await send([change])).json();
    expect(result.error).toBeTruthy();
    expect(() => applyChange(before, change, AT)).toThrow(result.error);
    expect(comparable(await mine())).toEqual(comparable(before));
  });

  it("swaps days the way the server would", async () => {
    for (const [from, to] of [["2026-12-22", "2026-12-24"], ["2026-12-22", "2026-12-29"], ["2026-12-30", "2026-12-24"], ["2026-12-22", "2026-12-22"]]) {
      const before = await mine();
      const local = swapAsChanges(before, from, to).reduce((data, c) => applyChange(data, c, AT), before);
      await swapPlans(from, to);
      expect(comparable(await mine())).toEqual(comparable(local));
    }
  });

  it("copies a planned day into outfits", async () => {
    const change = planAsOutfit(await mine(), "2026-12-22", "Tuesday", uuid(4));
    await send([change]);
    expect((await getOutfit(uuid(4)))?.items.map((i) => i.id)).toEqual(["tee", "jeans"]);
    const data = await mine();
    expect(() => planAsOutfit(data, "2026-12-30", "Nothing on", uuid(5))).toThrow("Nothing is planned");
  });
});

describe("the app itself", () => {
  // Shuffle and its builder are switched off, and signing in needs a connection.
  const ONLINE_ONLY = ["signin", "shuffle", "builder"];

  it("has an offline version of every page", () => {
    const app = readFileSync("src/app/_components/offline/LocalApp.tsx", "utf8");
    const pages = readdirSync("src/app", { recursive: true, encoding: "utf8" })
      .filter((file) => /(^|[\\/])page\.tsx$/.test(file))
      .map((file) => file.replaceAll("\\", "/").replace(/\/?page\.tsx$/, "").replace(/\[\w+\]/g, ":id"));
    expect(pages.length).toBeGreaterThan(20);
    for (const page of pages) if (!ONLINE_ONLY.includes(page)) expect(app, `src/app/${page} needs an entry in LocalApp.tsx`).toContain(`case "${page}":`);
  });

  it("finds the files a page needs", () => {
    const page = `<script src="/_next/static/chunks/a-1.js"></script><script>self.__next_f.push([1,"5:I[9,[\\"/_next/static/chunks/b~2.js\\"]"])</script>`;
    expect(assetsIn(page, "/offline")).toEqual(["/_next/static/chunks/a-1.js", "/_next/static/chunks/b~2.js"]);
    expect(assetsIn(`e.v(t=>["static/chunks/c.js","static/chunks/d.css"]`, "/_next/static/chunks/a.js")).toEqual(["/_next/static/chunks/c.js", "/_next/static/chunks/d.css"]);
    expect(assetsIn(`src:url(../media/font.p.woff2)format("woff2"),url(data:font/woff2;base64,x)`, "/_next/static/chunks/d.css")).toEqual(["/_next/static/media/font.p.woff2"]);
  });
});

describe("sending changes", () => {
  it("keeps going past one that's refused, and reports it", async () => {
    const results = await (await send([
      { name: "setFavorite", args: ["gone", true] },
      { name: "nonsense", args: [] } as unknown as Change,
      { name: "setFavorite", args: ["tee", true] },
    ])).json();
    expect(results.map((r: { error?: string }) => Boolean(r.error))).toEqual([true, true, false]);
    expect((await mine()).items.find((i) => i.id === "tee")?.favorite).toBe(true);
  });

  it("names what a refused change was about", async () => {
    const data = await mine();
    const about = (change: Change) => subjectOf(data, change);
    expect(about({ name: "setAway", args: [["boots", "tee"], "WASH"] })).toBe("The boots");
    expect(about({ name: "createOutfit", args: [{ id: uuid(1), name: "New", itemIds: [] }] })).toBe("New");
    expect(about({ name: "planOutfit", args: ["o1", "2026-12-22"] })).toBe("Friday");
    expect(about({ name: "savePlan", args: ["2026-12-22", { itemIds: [] }] })).toBe("Tue, Dec 22");
    expect(about({ name: "setWeekBlock", args: ["2026-12-22", "tee", true] })).toBe("The tee");
    expect(about({ name: "deleteItem", args: ["gone"] })).toBe("Something");
  });

  it("won't take someone else's changes, or a new item under someone else's id", async () => {
    expect((await send([{ name: "deleteItem", args: ["tee"] }], USER_B)).status).toBe(409);
    await prisma.item.update({ where: { id: "theirs" }, data: { id: uuid(9) } });
    const [result] = await (await send([{ name: "createItem", args: [{ id: uuid(9), name: "Mine now", category: "TOP", subtype: "x" }] }])).json();
    expect(result.error).toBeTruthy();
    expect((await prisma.item.findUnique({ where: { id: uuid(9) } }))?.userId).toBe(USER_B);
  });

  it("is closed when signed out", async () => {
    setCurrentUser(null);
    expect((await GET()).status).toBe(401);
    expect((await send([{ name: "deleteItem", args: ["tee"] }])).status).toBe(401);
    expect(await prisma.item.count()).toBe(5);
  });
});

describe("reading the phone's copy", () => {
  it("holds only this person's things", async () => {
    const data = (await (await GET()).json()) as Snapshot;
    expect(data).toMatchObject({ userId: USER_A, email: "a@test.dev" });
    expect(JSON.stringify(data)).not.toContain("theirs");
  });

  it("answers every question the way the database does", async () => {
    const data = await mine();
    expect(local.closetItems(data)).toEqual(await getClosetItems());
    expect(local.pickerItems(data)).toEqual(await getItems());
    expect(local.pickerItems(data, "c1")).toEqual(await getItems({ collectionId: "c1" }));
    expect(local.itemUsage(data, "tee")).toEqual(await getItemUsage("tee"));
    expect(local.outfits(data)).toEqual(await getOutfits());
    expect(local.outfit(data, "gone")).toBeNull();
    expect(local.collections(data)).toEqual(await getCollections());
    expect(local.matchMap(data)).toEqual(await getMatchMap());
    expect(local.matchEditorData(data, { id: "tee", category: "TOP" })).toEqual(await getMatchEditorData({ id: "tee", category: "TOP" }));
    expect(local.plansForRange(data, "2026-12-21", 1)).toEqual(await getPlansForRange("2026-12-21", 1));
    expect(local.weekBlocks(data, "2026-12-26")).toEqual(await getWeekBlocks("2026-12-26"));
    const order = (w: { itemId: string; date: string }[]) => w.map((x) => x.date + x.itemId).sort();
    expect(order(local.wears(data))).toEqual(order(await getWears()));
  });
});
