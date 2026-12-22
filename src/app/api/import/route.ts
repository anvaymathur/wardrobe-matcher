import { getCurrentUserId } from "@/lib/currentUser";
import { cleanText } from "@/lib/validate";
import { readProductLink } from "@/lib/links";
import { readProductPage, type ProductDetails } from "@/lib/productPage";
import { publicFetch } from "@/lib/publicFetch";

const MB = 1024 * 1024;

export type ImportResult =
  | { ok: true; product: Omit<ProductDetails, "image">; sourceUrl: string; /** data: address */ photo: string | null }
  | { ok: false; error: string };

/** Read a shop's product page so the item form can be filled in from it. */
export async function POST(req: Request): Promise<Response> {
  const reply = (result: ImportResult, status = 200) => Response.json(result, { status });
  if (!(await getCurrentUserId())) return reply({ ok: false, error: "Please sign in again." }, 401);

  const body: { url?: unknown } | null = await req.json().catch(() => null);
  const sourceUrl = readProductLink(cleanText(body?.url, 2000));
  if (!sourceUrl) return reply({ ok: false, error: "That doesn't look like a web address." }, 400);

  const page = await publicFetch(sourceUrl, { accept: "text/html", maxBytes: 4 * MB });
  const details = page?.type.includes("html") ? readProductPage(page.body.toString("utf8"), page.url) : null;
  if (!page || !details) {
    return reply({ ok: false, error: "That shop didn't let us read the page. You can still add it by hand." }, 422);
  }

  const { image, ...product } = details;
  const file = image ? await publicFetch(image, { accept: "image/jpeg,image/png,image/webp", maxBytes: 3 * MB }) : null;
  const photo = file && /^image\/(jpeg|png|webp)$/.test(file.type) ? `data:${file.type};base64,${file.body.toString("base64")}` : null;
  return reply({ ok: true, product, sourceUrl, photo });
}
