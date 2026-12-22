import { describe, expect, it } from "vitest";
import { closetInsights } from "@/lib/insights";
import type { ClosetItem } from "@/lib/items";
import { describeWeather, forecastUrl, readForecast, roundPlace } from "@/lib/weather";

const item = (id: string, away: string | null = null): ClosetItem => ({
  id, name: id, category: "TOP", subtype: "tee", color: null, imagePath: null, favorite: false, matchCount: 0, collectionIds: [], away,
});

describe("closet insights", () => {
  const items = [item("a"), item("b"), item("never"), item("stored", "STORAGE")];
  const wears = [
    { itemId: "a", date: "2026-12-20" }, { itemId: "a", date: "2026-12-01" }, { itemId: "a", date: "2026-12-25" },
    { itemId: "b", date: "2026-10-01" },
  ];

  it("counts days that have arrived, not ones still ahead", () => {
    const { mostWorn, daysPlanned, wornShare } = closetInsights(items, wears, "2026-12-22");
    expect(mostWorn.map((w) => [w.item.id, w.times, w.last])).toEqual([["a", 2, "2026-12-20"], ["b", 1, "2026-10-01"]]);
    expect(daysPlanned).toBe(3);
    expect(wornShare).toBe(50);
  });

  it("lists neglected items, never-worn first, leaving out stored ones", () => {
    expect(closetInsights(items, wears, "2026-12-22").leftOut.map((w) => w.item.id)).toEqual(["never", "b"]);
    // Too new to call anything neglected.
    expect(closetInsights(items, [{ itemId: "a", date: "2026-12-21" }], "2026-12-22").leftOut).toEqual([]);
  });
});

describe("weather", () => {
  it("reads a forecast, skipping days with gaps", () => {
    const daily = { time: ["2026-12-22", "2026-12-23"], weather_code: [61, 0], temperature_2m_max: [54.6, null], temperature_2m_min: [41.2, 30], precipitation_probability_max: [70, 0] };
    const { days } = readForecast({ daily }, "F");
    expect(days).toEqual({ "2026-12-22": { high: 55, low: 41, rain: 70, sky: "rain" } });
    expect(describeWeather(days["2026-12-22"], "F")).toBe("41-55°F, rain (70% chance of rain or snow)");
    expect(readForecast({ error: true }, "C").days).toEqual({});
  });

  it("only ever uses a rounded location", () => {
    const place = roundPlace(40.748817, -73.985428)!;
    expect(place).toEqual({ lat: 40.7, lon: -74 });
    expect(forecastUrl(place, "C")).toContain("latitude=40.7&longitude=-74&");
    expect(roundPlace(120, 0)).toBeNull();
    expect(roundPlace("x", 0)).toBeNull();
  });
});
