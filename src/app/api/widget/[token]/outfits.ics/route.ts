import { outfitCalendar } from "@/lib/calendar";
import { addDays, todayKey } from "@/lib/weekDates";
import { widgetDays, widgetOwner } from "@/lib/widget";

/** Planned outfits as a calendar to subscribe to: two weeks back, ten ahead. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const userId = await widgetOwner((await params).token);
  if (!userId) return new Response("This calendar link has been turned off.", { status: 404 });
  const days = await widgetDays(userId, addDays(todayKey("UTC"), -14), 84);
  return new Response(outfitCalendar(days, new URL(req.url).origin), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "private, max-age=900",
      "X-Robots-Tag": "noindex",
    },
  });
}
