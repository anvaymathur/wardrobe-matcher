import { isPictureSize, outfitPicture } from "@/lib/outfitPicture";
import { dayName, monthDay } from "@/lib/weekDates";
import { widgetDate, widgetDays, widgetOwner } from "@/lib/widget";

/** Today's outfit as a picture, for home screen widgets. The address itself is
 * the key (see lib/widget.ts), so this doesn't look at the session. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const userId = await widgetOwner((await params).token);
  if (!userId) return new Response("This widget link has been turned off.", { status: 404 });

  const url = new URL(req.url);
  const size = url.searchParams.get("size") ?? "";
  const { date, label } = widgetDate(url.searchParams.get("tz") ?? undefined);
  const [day] = await widgetDays(userId, date, 1);
  return outfitPicture({
    size: isPictureSize(size) ? size : "medium",
    light: url.searchParams.get("theme") === "light",
    title: label,
    aside: `${dayName(date)} ${monthDay(date)}`,
    items: day?.items ?? [],
    note: day?.note ?? null,
    origin: url.origin,
    cache: "private, max-age=300",
  });
}
