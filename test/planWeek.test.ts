import { beforeEach, describe, expect, it } from "vitest";
import { AliasTable, loadCloset } from "@/lib/ai/closet";
import { planWeekWith } from "@/lib/ai/planWeek";
import { suggestOutfitsFor } from "@/lib/ai/suggestOutfits";
import { prisma } from "@/lib/prisma";
import { jsonModel, promptText } from "./aiMock";
import { USER_A } from "./setup";

beforeEach(async () => {
  const item = (id: string, category: string, away: string | null = null) => ({ id, name: `Item ${id}`, category, subtype: "x", away, userId: USER_A });
  await prisma.item.createMany({
    data: [item("tee", "TOP"), item("polo", "TOP"), item("shirt", "TOP"), item("knit", "TOP"), item("dirty", "TOP", "WASH"), item("jeans", "BOTTOM"), item("chinos", "BOTTOM"), item("boots", "SHOES")],
  });
});

async function setup() {
  const aliases = new AliasTable((await loadCloset(USER_A)).items.map((i) => i.id));
  return (...ids: string[]) => ids.map((id) => aliases.alias(id)!);
}
const summary = (id: string, category: string) => ({ id, name: id, category, subtype: "x", imagePath: null });

describe("filling the empty days", () => {
  const empty = [{ date: "2026-12-23", weather: "20-30°F, snow" }, { date: "2026-12-24" }, { date: "2026-12-25" }];
  const planned = { "2026-12-21": { note: null, items: [summary("tee", "TOP"), summary("boots", "SHOES")] } };

  it("keeps its own rules whatever the model answers", async () => {
    const a = await setup();
    const model = jsonModel({
      days: [
        { day: 1, items: a("polo", "jeans", "boots"), reason: "warm" }, // boots are once-only and already used
        { day: 2, items: a("polo", "chinos"), reason: "repeats the polo" },
        { day: 3, items: [...a("dirty", "shirt", "chinos", "jeans"), "i99"], reason: "messy" },
        { day: 9, items: a("shirt", "jeans"), reason: "no such day" },
      ],
    });
    const ideas = await planWeekWith(USER_A, { empty, planned, onceOnly: ["boots"], wish: "office" }, model);
    expect(ideas).toEqual([
      { date: "2026-12-23", itemIds: ["polo", "jeans"], reason: "warm" },
      { date: "2026-12-25", itemIds: ["shirt", "chinos"], reason: "messy" },
    ]);
    const prompt = promptText(model);
    expect(prompt).toContain("1. Wednesday, 20-30°F, snow");
    expect(prompt).not.toContain("Item dirty"); // in the wash
    expect(prompt).not.toContain("Item tee"); // top already worn this week
  });

  it("repeats tops only when there are fewer of them than days", async () => {
    await prisma.item.deleteMany({ where: { id: { in: ["shirt", "knit"] } } });
    const a = await setup();
    const days = [1, 2, 3].map((day) => ({ day, items: a("polo", "jeans"), reason: "" }));
    const ideas = await planWeekWith(USER_A, { empty, planned, onceOnly: [], wish: "" }, jsonModel({ days }));
    expect(ideas).toHaveLength(3);
    // Marked "don't repeat", so it's used once even so.
    expect(await planWeekWith(USER_A, { empty, planned, onceOnly: ["polo"], wish: "" }, jsonModel({ days }))).toHaveLength(1);
  });

  it("says so when there's nothing left to wear, without asking the model", async () => {
    await prisma.item.updateMany({ where: { category: "BOTTOM" }, data: { away: "WASH" } });
    const model = jsonModel({ days: [] });
    await expect(planWeekWith(USER_A, { empty, planned: {}, onceOnly: [], wish: "" }, model)).rejects.toThrow(/any tops and bottoms left/);
    expect(model.doGenerateCalls).toHaveLength(0);
  });
});

describe("outfit ideas", () => {
  it("leave out washing unless you picked it yourself", async () => {
    const a = await setup();
    const answer = { outfits: [{ name: "One", items: a("dirty", "jeans", "boots"), reason: "" }] };
    expect((await suggestOutfitsFor(USER_A, {}, jsonModel(answer)))[0].itemIds).toEqual(["jeans", "boots"]);
    expect((await suggestOutfitsFor(USER_A, { anchorItemIds: ["dirty"] }, jsonModel(answer)))[0].itemIds).toEqual(["dirty", "jeans", "boots"]);
  });
});
