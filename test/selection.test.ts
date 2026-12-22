import { describe, expect, it } from "vitest";
import { goesWithAll, toggleItem } from "@/lib/selection";

const item = (id: string, category: string) => ({ id, category, name: id, subtype: "x", imagePath: null });
const items = [item("t1", "TOP"), item("t2", "TOP"), item("b1", "BOTTOM"), item("s1", "SHOES"), item("s2", "SHOES")];

describe("picking items", () => {
  it("keeps one per type for outfits, any number for collections", () => {
    expect(toggleItem(["t1", "b1"], "t2", items, true)).toEqual(["b1", "t2"]);
    expect(toggleItem(["t1", "b1"], "t2", items, false)).toEqual(["t1", "b1", "t2"]);
    expect(toggleItem(["t1", "b1"], "t1", items, true)).toEqual(["b1"]);
  });

  it("marks only items matched with every pick of another type", () => {
    const matches = { s1: ["t1", "b1"], s2: ["t1"], t2: ["b1"] };
    expect([...goesWithAll(items, ["t1", "b1"], matches)].sort()).toEqual(["s1", "t2"]);
    expect(goesWithAll(items, [], matches).size).toBe(0);
  });
});
