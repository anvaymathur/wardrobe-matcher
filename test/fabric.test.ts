import { describe, expect, it } from "vitest";
import { fabricColor } from "@/lib/fabric";
import { dayNumber } from "@/lib/weekDates";

describe("colors", () => {
  it("draws an item in the color it was described as", () => {
    expect(fabricColor("Navy")).toBe(fabricColor("navy blue"));
    expect(fabricColor("light blue")).toContain("white");
    expect(fabricColor("dark green")).toContain("black");
    expect(fabricColor("predominantly plaid")).toBeNull(); // "red" isn't a word in there
    expect(fabricColor(null)).toBeNull();
  });
  it("gives each weekday its own ticket", () => {
    expect(["2026-12-27", "2026-12-28", "2027-01-02"].map(dayNumber)).toEqual([0, 1, 6]);
  });
});
