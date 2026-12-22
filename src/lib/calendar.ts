import type { WidgetDay } from "@/lib/widget";
import { addDays } from "@/lib/weekDates";

const escape = (text: string) => text.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

/** Calendar lines may be at most 75 bytes; longer ones continue after a space. */
function fold(line: string): string {
  const parts: string[] = [];
  let part = "";
  for (const char of line) {
    if (Buffer.byteLength(part + char) > 74) {
      parts.push(part);
      part = "";
    }
    part += char;
  }
  return [...parts, part].join("\r\n ");
}

const compact = (key: string) => key.replaceAll("-", "");

/** Planned days as an iCalendar feed of all-day events. */
export function outfitCalendar(days: WidgetDay[], appUrl: string, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const events = days.flatMap(({ date, note, items }) => {
    const names = items.map((i) => i.name).join(", ");
    return [
      "BEGIN:VEVENT",
      `UID:outfit-${date}@wardrobe-matcher`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
      `SUMMARY:${escape(names || note || "Outfit")}`,
      ...(names && note ? [`DESCRIPTION:${escape(note)}`] : []),
      `URL:${appUrl}/week/${date}`,
      "TRANSP:TRANSPARENT", // doesn't mark the day as busy
      "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wardrobe Matcher//Outfits//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Outfits", "REFRESH-INTERVAL;VALUE=DURATION:PT4H", "X-PUBLISHED-TTL:PT4H", ...events, "END:VCALENDAR"]
    .map(fold)
    .join("\r\n") + "\r\n";
}
