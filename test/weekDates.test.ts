import { describe, expect, it } from "vitest";
import { addDays, isValidKey, todayKey, weekLabel, weekStartKey, weekTitle } from "@/lib/weekDates";

describe("week dates", () => {
  it("uses the person's time zone for today, not the server's", () => {
    const evening = new Date("2026-09-08T02:30:00Z"); // still Sep 7 in New York
    expect(todayKey("UTC", evening)).toBe("2026-09-08");
    expect(todayKey("America/New_York", evening)).toBe("2026-09-07");
    expect(() => todayKey("Not/AZone", evening)).not.toThrow();
  });

  it("starts weeks on Monday, across a year end", () => {
    expect(weekStartKey("2026-09-13")).toBe("2026-09-07"); // Sunday
    expect(weekStartKey("2027-01-01")).toBe("2026-12-28");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("rejects days that don't exist", () => {
    expect(isValidKey("2026-09-07")).toBe(true);
    for (const bad of ["2026-02-31", "2026-13-01", "2026-9-7", "", null, 5]) expect(isValidKey(bad)).toBe(false);
  });

  it("names nearby weeks", () => {
    expect(weekLabel("2026-12-14")).toBe("Dec 14 – 20");
    expect(weekLabel("2026-12-28")).toBe("Dec 28 – Jan 3");
    expect(weekTitle("2026-09-07", "2026-09-07")).toBe("This week");
    expect(weekTitle("2026-09-14", "2026-09-07")).toBe("Next week");
    expect(weekTitle("2026-08-17", "2026-09-07")).toBe("3 weeks ago");
    expect(weekTitle("2026-09-21", "2026-09-07")).toBe("2 weeks ahead");
  });
});
