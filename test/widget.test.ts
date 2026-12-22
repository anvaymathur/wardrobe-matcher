import { describe, expect, it } from "vitest";
import { savePlan } from "@/lib/actions/planner";
import { makeWidgetLink, turnOffWidgetLink } from "@/lib/actions/widget";
import { outfitCalendar } from "@/lib/calendar";
import { prisma } from "@/lib/prisma";
import { widgetDate, widgetDays, widgetOwner } from "@/lib/widget";
import { USER_A, USER_B } from "./setup";

async function link() {
  const result = await makeWidgetLink();
  if (!result.ok) throw new Error(result.error);
  return result.data.token;
}

describe("widget links", () => {
  it("open for their owner only, until replaced or turned off", async () => {
    const first = await link();
    expect(await widgetOwner(first)).toBe(USER_A);
    expect(await widgetOwner(`${first.slice(0, -1)}!`)).toBeNull();
    expect(await widgetOwner("")).toBeNull();

    const second = await link();
    expect(await widgetOwner(first)).toBeNull();
    expect(await widgetOwner(second)).toBe(USER_A);

    await turnOffWidgetLink();
    expect(await widgetOwner(second)).toBeNull();
  });

  it("never stores the link itself", async () => {
    const token = await link();
    expect(JSON.stringify(await prisma.widgetLink.findMany())).not.toContain(token);
  });

  it("shows only that person's days", async () => {
    await prisma.item.create({ data: { id: "tee", name: "Tee", category: "TOP", subtype: "tee", userId: USER_A } });
    await savePlan("2026-09-08", { itemIds: ["tee"], note: "gym" });
    expect(await widgetDays(USER_A, "2026-09-08", 1)).toMatchObject([{ date: "2026-09-08", note: "gym", items: [{ name: "Tee" }] }]);
    expect(await widgetDays(USER_A, "2026-09-09", 7)).toEqual([]);
    expect(await widgetDays(USER_B, "2026-09-08", 1)).toEqual([]);
  });

  it("moves on to tomorrow at 8pm where the phone is", () => {
    const now = new Date("2026-09-09T00:30:00Z"); // 8:30pm on the 8th in New York
    expect(widgetDate("America/New_York", now)).toEqual({ date: "2026-09-09", label: "Tomorrow" });
    expect(widgetDate("America/Los_Angeles", now)).toEqual({ date: "2026-09-08", label: "Today" });
    expect(widgetDate("Not/AZone", now).label).toBe("Today");
  });
});

describe("calendar feed", () => {
  it("writes valid all-day events, escaped and folded", () => {
    const items = [{ id: "a", name: "Shirt, blue; the soft one with quite a long name — très élégant", category: "TOP", subtype: "x", imagePath: null }];
    const text = outfitCalendar([{ date: "2026-12-31", note: "Party\nat Sam's", items }], "https://app.test", new Date("2026-12-22T10:00:00Z"));
    expect(text.split("\r\n").every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
    const unfolded = text.replaceAll("\r\n ", "");
    expect(unfolded).toContain("SUMMARY:Shirt\\, blue\\; the soft one");
    expect(unfolded).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101");
    expect(unfolded).toContain("DESCRIPTION:Party\\nat Sam's");
    expect(unfolded).toContain("DTSTAMP:20261222T100000Z");
  });
});
