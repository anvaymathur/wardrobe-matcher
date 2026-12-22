import { cookies, headers } from "next/headers";
import { todayKey } from "@/lib/weekDates";

export const TIME_ZONE_COOKIE = "tz";

/** Today for the person looking at the page. The server runs in UTC, so its own
 * date is a day ahead on an American evening. The browser stores its time zone
 * in a cookie; before that exists, Vercel's location header is used. */
export async function getToday(): Promise<string> {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  const cookie = jar.get(TIME_ZONE_COOKIE)?.value;
  return todayKey(cookie ? decodeURIComponent(cookie) : (head.get("x-vercel-ip-timezone") ?? undefined));
}
