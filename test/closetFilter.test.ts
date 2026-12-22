import { describe, expect, it } from "vitest";
import { filterCloset, NO_FILTER, readFilter, writeFilter } from "@/lib/closetFilter";
import type { ClosetItem } from "@/lib/items";

const item = (over: Partial<ClosetItem> & { id: string }): ClosetItem => ({
  name: over.id, category: "TOP", subtype: "tee", color: null, imagePath: null,
  favorite: false, matchCount: 0, collectionIds: [], away: null, ...over,
});

const closet = [
  item({ id: "t1", name: "White Tee", subtype: "t-shirt", color: "white", favorite: true, matchCount: 1 }),
  item({ id: "t2", name: "Black Hoodie", subtype: "hoodie" }),
  item({ id: "b1", name: "Blue Jeans", category: "BOTTOM", subtype: "jeans", color: "blue", matchCount: 3 }),
];
const ids = (filter: Partial<typeof NO_FILTER>) => filterCloset(closet, { ...NO_FILTER, ...filter }).map((i) => i.id);

describe("closet filter", () => {
  it("keeps the given order by default", () => expect(ids({})).toEqual(["t1", "t2", "b1"]));

  it("filters by category, favorite and unmatched", () => {
    expect(ids({ category: "TOP" })).toEqual(["t1", "t2"]);
    expect(ids({ favorite: true })).toEqual(["t1"]);
    expect(ids({ unmatched: true })).toEqual(["t2"]);
  });

  it("hides stored items until asked for, but not the washing", () => {
    const items = [item({ id: "a" }), item({ id: "b", away: "WASH" }), item({ id: "c", away: "STORAGE" })];
    const show = (away: typeof NO_FILTER.away) => filterCloset(items, { ...NO_FILTER, away }).map((i) => i.id);
    expect(show(null)).toEqual(["a", "b"]);
    expect(show("WASH")).toEqual(["b"]);
    expect(show("STORAGE")).toEqual(["c"]);
  });

  it("searches name, type and color, needing every word", () => {
    expect(ids({ q: "JEANS" })).toEqual(["b1"]);
    expect(ids({ q: "white" })).toEqual(["t1"]);
    expect(ids({ q: "hoodie black" })).toEqual(["t2"]);
    expect(ids({ q: "hoodie white" })).toEqual([]);
  });

  it("sorts by name and by matches without changing its input", () => {
    expect(ids({ sort: "name" })).toEqual(["t2", "b1", "t1"]);
    expect(ids({ sort: "matches" })).toEqual(["b1", "t1", "t2"]);
    expect(closet.map((i) => i.id)).toEqual(["t1", "t2", "b1"]);
  });

  it("survives a round trip through the address bar and ignores junk", () => {
    const filter = { q: "blue jeans", category: "BOTTOM", favorite: true, unmatched: true, away: "WASH" as const, sort: "name" as const };
    expect(readFilter(new URLSearchParams(writeFilter(filter)))).toEqual(filter);
    expect(writeFilter(NO_FILTER)).toBe("");
    expect(readFilter(new URLSearchParams("category=HATS&sort=toString"))).toEqual(NO_FILTER);
  });
});
