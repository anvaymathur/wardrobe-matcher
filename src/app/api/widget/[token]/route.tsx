import { ImageResponse } from "next/og";
import { isBlobUrl } from "@/lib/input";
import type { ItemSummary } from "@/lib/types";
import { dayName, monthDay } from "@/lib/weekDates";
import { widgetDate, widgetDays, widgetOwner } from "@/lib/widget";

// Today's outfit as a picture, for home screen widgets. The address itself is
// the key (see lib/widget.ts), so this doesn't look at the session.

const SIZES = { small: [510, 510], medium: [1092, 510], large: [1092, 1146] } as const;
type Size = keyof typeof SIZES;

const THEMES = {
  dark: { bg: "#0f131a", tile: "#222a37", ink: "#edf0f5", muted: "#9ba6b8", accent: "#8fb8ec", stitch: "#e3a565" },
  light: { bg: "#f5f7fa", tile: "#e9edf3", ink: "#161c28", muted: "#586273", accent: "#2b558c", stitch: "#9a5313" },
};

const TINT: Record<string, string> = { TOP: "#1d4a63", BOTTOM: "#363f6b", OUTERWEAR: "#5a4420", SHOES: "#5c2c3a" };

/** Photos are fetched here so that one bad file leaves a named tile instead of
 * breaking the whole picture. Only our own storage is ever contacted. */
async function photo(item: ItemSummary, origin: string): Promise<string | null> {
  const src = item.imagePath;
  if (!src || !(isBlobUrl(src) || /^\/uploads\/[\w.-]+$/.test(src))) return null;
  try {
    const res = await fetch(new URL(src, origin), { signal: AbortSignal.timeout(5000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(jpeg|png|gif)$/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const userId = await widgetOwner((await params).token);
  if (!userId) return new Response("This widget link has been turned off.", { status: 404 });

  const url = new URL(req.url);
  const asked = url.searchParams.get("size") ?? "";
  const size: Size = Object.hasOwn(SIZES, asked) ? (asked as Size) : "medium";
  const [width, height] = SIZES[size];
  const c = url.searchParams.get("theme") === "light" ? THEMES.light : THEMES.dark;

  const { date, label } = widgetDate(url.searchParams.get("tz") ?? undefined);
  const [day] = await widgetDays(userId, date, 1);
  const shown = await Promise.all(
    (day?.items ?? []).slice(0, 4).map(async (item) => ({ ...item, src: await photo(item, url.origin) })),
  );

  const pad = 36;
  const wide = size === "medium";
  const board = wide ? height - pad * 2 : width - pad * 2;
  const boardHeight = wide ? board : height - pad * 2 - (size === "small" ? 64 : 250); // room for the words
  const gap = 12;
  const columns = shown.length > 1 ? 2 : 1;
  const rows = shown.length > 2 ? 2 : 1;
  const tile = (i: number) => ({
    // Three items: the first takes a whole column.
    width: (board - gap * (columns - 1)) / columns,
    height: shown.length === 3 && i === 0 ? boardHeight : (boardHeight - gap * (rows - 1)) / rows,
  });
  const tiles = shown.map((item, i) => (
    <div key={item.id} style={{ display: "flex", ...tile(i), borderRadius: 28, overflow: "hidden", background: item.src ? c.tile : TINT[item.category], alignItems: "center", justifyContent: "center" }}>
      {item.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.src} alt="" width={tile(i).width} height={tile(i).height} style={{ objectFit: "cover", borderRadius: 28 }} />
      ) : (
        <div style={{ display: "flex", padding: 16, fontSize: size === "small" ? 24 : 30, color: "#ffffff", textAlign: "center" }}>{item.name}</div>
      )}
    </div>
  ));

  const heading = (
    <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
      <div style={{ fontSize: size === "small" ? 38 : 52, fontWeight: 700, color: c.ink }}>{label}</div>
      <div style={{ fontSize: size === "small" ? 28 : 34, color: c.muted }}>{`${dayName(date)} ${monthDay(date)}`}</div>
    </div>
  );
  const words = (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 10, overflow: "hidden" }}>
      {heading}
      {(wide ? (day?.items ?? []).slice(0, 4).map((i) => i.name) : [(day?.items ?? []).map((i) => i.name).join(", ")]).map((name) => (
        <div key={name} style={{ display: "block", fontSize: 38, color: c.ink, lineClamp: 1 }}>
          {name}
        </div>
      ))}
      {day?.note ? <div style={{ display: "block", marginTop: 8, fontSize: 36, color: c.stitch, lineClamp: 2 }}>{day.note}</div> : null}
    </div>
  );

  const body = shown.length ? (
    <div style={{ display: "flex", flexDirection: wide ? "row" : "column", width: "100%", height: "100%", gap: wide ? 40 : 20 }}>
      <div style={{ display: "flex", flexDirection: "column", flexWrap: "wrap", width: board, height: boardHeight, gap }}>{tiles}</div>
      {size === "small" ? heading : words}
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", gap: 14, border: `4px dashed ${c.tile}`, borderRadius: 40 }}>
      {heading}
      <div style={{ display: "block", padding: "0 32px", fontSize: size === "small" ? 28 : 34, color: day?.note ? c.stitch : c.muted, textAlign: "center", lineClamp: 3 }}>{day?.note ?? "Nothing planned yet"}</div>
    </div>
  );

  return new ImageResponse(<div style={{ display: "flex", width: "100%", height: "100%", padding: pad, background: c.bg }}>{body}</div>, {
    width,
    height,
    headers: { "Cache-Control": "private, max-age=300", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" },
  });
}
