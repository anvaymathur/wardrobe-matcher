// Date math for the planner, free of server imports so client components can use
// it. A "day key" is a calendar day with no time zone, "YYYY-MM-DD"; math runs in
// UTC so daylight saving never shifts it.

export function keyToDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function dateToKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(key: string, n: number): string {
  const d = keyToDate(key);
  d.setUTCDate(d.getUTCDate() + n);
  return dateToKey(d);
}

/** Today's key in `timeZone`, or wherever this code is running. */
export function todayKey(timeZone?: string, now = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  const format = (tz?: string) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  try {
    return format(timeZone);
  } catch {
    return format(); // unknown time zone name
  }
}

/** The Monday of the week containing `key`. */
export function weekStartKey(key: string): string {
  const sinceMonday = (keyToDate(key).getUTCDay() + 6) % 7;
  return addDays(key, -sinceMonday);
}

/** True only for real days: "2026-02-31" has the right shape but isn't one. */
export function isValidKey(key: unknown): key is string {
  if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const date = keyToDate(key);
  return !Number.isNaN(date.getTime()) && dateToKey(date) === key;
}

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const fmt = new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
  return (key: string) => fmt.format(keyToDate(key));
};

export const dayName = formatter({ weekday: "short" });
export const longDayName = formatter({ weekday: "long" });
export const monthDay = formatter({ month: "short", day: "numeric" });
/** 0 for Sunday to 6 for Saturday: the `data-day` that gives a day its color. */
export const dayNumber = (key: string) => keyToDate(key).getUTCDay();
/** "Dec 14 – 20", or "Dec 28 – Jan 3" across months. */
export function weekLabel(startKey: string): string {
  const end = addDays(startKey, 6);
  const sameMonth = end.slice(0, 7) === startKey.slice(0, 7);
  return `${monthDay(startKey)} – ${sameMonth ? Number(end.slice(8)) : monthDay(end)}`;
}

/** "This week", "Next week", "Last week", or "3 weeks ahead". */
export function weekTitle(startKey: string, todayStart: string): string {
  if (startKey === todayStart) return "This week";
  if (startKey === addDays(todayStart, 7)) return "Next week";
  if (startKey === addDays(todayStart, -7)) return "Last week";
  const weeks = Math.round((keyToDate(startKey).getTime() - keyToDate(todayStart).getTime()) / (7 * 86_400_000));
  return weeks > 0 ? `${weeks} weeks ahead` : `${-weeks} weeks ago`;
}

/** The 7 day keys of the week starting at `startKey` (a Monday). */
export const weekDays = (startKey: string) => Array.from({ length: 7 }, (_, i) => addDays(startKey, i));
