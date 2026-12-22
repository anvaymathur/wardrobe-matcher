import { ImageResponse } from "next/og";
import { isBlobUrl } from "@/lib/validate";
import type { ItemSummary } from "@/lib/types";

// Draws an outfit as a PNG, for home screen widgets and for sharing.

const SIZES = { small: [510, 510], medium: [1092, 510], large: [1092, 1146] } as const;
export type PictureSize = keyof typeof SIZES;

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

export const isPictureSize = (value: string): value is PictureSize => Object.hasOwn(SIZES, value);

export async function outfitPicture({
  size,
  light,
  title,
  aside,
  items,
  note,
  origin,
  cache,
}: {
  size: PictureSize;
  light: boolean;
  title: string;
  /** Smaller words beside the title, like the date. */
  aside?: string;
  items: ItemSummary[];
  note: string | null;
  /** This site's address, for photos stored with the app itself. */
  origin: string;
  cache: string;
}): Promise<Response> {
  const [width, height] = SIZES[size];
  const c = light ? THEMES.light : THEMES.dark;
  const shown = await Promise.all(
    items.slice(0, 4).map(async (item) => ({ ...item, src: await photo(item, origin) })),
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
      <div style={{ fontSize: size === "small" ? 38 : 52, fontWeight: 700, color: c.ink }}>{title}</div>
      <div style={{ fontSize: size === "small" ? 28 : 34, color: c.muted }}>{aside ?? ""}</div>
    </div>
  );
  const words = (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 10, overflow: "hidden" }}>
      {heading}
      {(wide ? items.slice(0, 4).map((i) => i.name) : [items.map((i) => i.name).join(", ")]).map((name) => (
        <div key={name} style={{ display: "block", fontSize: 38, color: c.ink, lineClamp: 1 }}>
          {name}
        </div>
      ))}
      {note ? <div style={{ display: "block", marginTop: 8, fontSize: 36, color: c.stitch, lineClamp: 2 }}>{note}</div> : null}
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
      <div style={{ display: "block", padding: "0 32px", fontSize: size === "small" ? 28 : 34, color: note ? c.stitch : c.muted, textAlign: "center", lineClamp: 3 }}>{note ?? "Nothing planned yet"}</div>
    </div>
  );

  return new ImageResponse(<div style={{ display: "flex", width: "100%", height: "100%", padding: pad, background: c.bg }}>{body}</div>, {
    width,
    height,
    headers: { "Cache-Control": cache, "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" },
  });
}
