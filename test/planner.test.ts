import { beforeEach, describe, expect, it } from "vitest";
import { clearPlan, loadWeekPlans, savePlan, savePlanAsOutfit, setWeekBlock, swapPlans } from "@/lib/actions/planner";
import { getPlansForRange, getWeekBlocks } from "@/lib/planner";
import { prisma } from "@/lib/prisma";
import { USER_A, USER_B } from "./setup";

const MONDAY = "2026-09-07";
const TUESDAY = "2026-09-08";
const THURSDAY = "2026-09-10";

beforeEach(async () => {
  await prisma.item.createMany({
    data: [
      { id: "tee", name: "Tee", category: "TOP", subtype: "tee", userId: USER_A },
      { id: "jeans", name: "Jeans", category: "BOTTOM", subtype: "jeans", userId: USER_A },
      { id: "theirs", name: "Theirs", category: "TOP", subtype: "tee", userId: USER_B },
    ],
  });
});

/** The week as { date: [note, ...item ids] }. */
async function week(start = MONDAY, weeks = 1) {
  const plans = await getPlansForRange(start, weeks);
  return Object.fromEntries(
    Object.entries(plans).map(([date, p]) => [date, [p.note, ...p.items.map((i) => i.id).sort()]]),
  );
}

describe("planning a day", () => {
  it("saves, replaces and clears a plan", async () => {
    await savePlan(TUESDAY, { itemIds: ["tee", "jeans"], note: " dinner " });
    expect(await week()).toEqual({ [TUESDAY]: ["dinner", "jeans", "tee"] });
    await savePlan(TUESDAY, { itemIds: ["tee"], note: "" });
    expect(await week()).toEqual({ [TUESDAY]: [null, "tee"] });
    await clearPlan(TUESDAY);
    expect(await week()).toEqual({});
  });

  it("keeps a day that only has a note, and clears one with nothing", async () => {
    await savePlan(TUESDAY, { itemIds: [], note: "travelling" });
    expect(await week()).toEqual({ [TUESDAY]: ["travelling"] });
    await savePlan(TUESDAY, { itemIds: [], note: "  " });
    expect(await week()).toEqual({});
  });

  it("ignores items the user doesn't own and refuses impossible dates", async () => {
    await savePlan(TUESDAY, { itemIds: ["tee", "theirs"] });
    expect(await week()).toEqual({ [TUESDAY]: [null, "tee"] });
    expect((await savePlan("2026-02-31", { itemIds: ["tee"] })).ok).toBe(false);
  });

  it("reads a window of weeks, and only that window", async () => {
    await savePlan("2026-09-06", { itemIds: ["tee"] }); // the Sunday before
    await savePlan(MONDAY, { itemIds: ["tee"] });
    await savePlan("2026-09-20", { itemIds: ["tee"] }); // last day of week 2
    await savePlan("2026-09-21", { itemIds: ["tee"] });
    expect(Object.keys(await week(MONDAY, 2)).sort()).toEqual([MONDAY, "2026-09-20"]);
    expect(await loadWeekPlans("nonsense")).toEqual({});
  });
});

describe("swapping days", () => {
  it("trades outfits along with their notes", async () => {
    await savePlan(TUESDAY, { itemIds: ["tee"], note: "gym" });
    await savePlan(THURSDAY, { itemIds: ["jeans"], note: "dinner" });
    expect((await swapPlans(TUESDAY, THURSDAY)).ok).toBe(true);
    expect(await week()).toEqual({ [TUESDAY]: ["dinner", "jeans"], [THURSDAY]: ["gym", "tee"] });
  });

  it("moves a plan to an empty day, from either side", async () => {
    await savePlan(TUESDAY, { itemIds: ["tee"], note: "gym" });
    await swapPlans(TUESDAY, THURSDAY);
    expect(await week()).toEqual({ [THURSDAY]: ["gym", "tee"] });
    await swapPlans(TUESDAY, THURSDAY);
    expect(await week()).toEqual({ [TUESDAY]: ["gym", "tee"] });
  });
});

describe("don't repeat this week", () => {
  it("applies to the whole week and can be set twice safely", async () => {
    await setWeekBlock(TUESDAY, "tee", true);
    await setWeekBlock(THURSDAY, "tee", true);
    expect(await getWeekBlocks(MONDAY)).toEqual(["tee"]);
    expect(await getWeekBlocks("2026-09-14")).toEqual([]);
    await setWeekBlock(MONDAY, "tee", false);
    expect(await getWeekBlocks(MONDAY)).toEqual([]);
  });

  it("won't take an item the user doesn't own", async () => {
    expect((await setWeekBlock(MONDAY, "theirs", true)).ok).toBe(false);
    expect(await prisma.plannedWeekBlock.count()).toBe(0);
  });
});

describe("saving a day as an outfit", () => {
  it("copies the items, and refuses an empty day", async () => {
    await savePlan(TUESDAY, { itemIds: ["tee", "jeans"] });
    expect((await savePlanAsOutfit(TUESDAY, "Tue look")).ok).toBe(true);
    const outfit = await prisma.outfit.findFirst({ include: { items: true } });
    expect(outfit).toMatchObject({ name: "Tue look", userId: USER_A });
    expect(outfit?.items).toHaveLength(2);
    expect((await savePlanAsOutfit(THURSDAY, "Nothing")).ok).toBe(false);
  });
});
