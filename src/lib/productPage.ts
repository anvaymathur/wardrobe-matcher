import { CATEGORIES, COMMON_TYPES, type Category } from "@/lib/types";

export type ProductDetails = { name: string; category: Category | null; subtype: string; color: string; notes: string; image: string | null };

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
const decode = (text: string) =>
  text
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, n: string) => {
      const code = n[0].toLowerCase() === "x" ? parseInt(n.slice(1), 16) : Number(n);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    })
    .replace(/&(\w+);/g, (all, name: string) => ENTITIES[name.toLowerCase()] ?? all);
const clean = (value: unknown, max: number) =>
  typeof value === "string" ? decode(value.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim().slice(0, max) : "";

function metaTags(html: string): Map<string, string> {
  const tags = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const attr = (name: string) => tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"));
    const key = attr("property") ?? attr("name");
    const content = attr("content");
    const k = (key?.[2] ?? key?.[3])?.toLowerCase();
    if (k && content && !tags.has(k)) tags.set(k, content[2] ?? content[3] ?? "");
  }
  return tags;
}

type Json = { [key: string]: unknown };
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null && !Array.isArray(value);

/** The page's schema.org Product, which most shops include for search engines. */
function productData(html: string): Json | null {
  for (const [, body] of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      continue;
    }
    const queue = [data];
    for (let i = 0; i < queue.length && i < 200; i++) {
      const node = queue[i];
      if (Array.isArray(node)) queue.push(...node);
      else if (isObject(node)) {
        if (/^(Product|ProductGroup)$/.test([node["@type"]].flat().map(String).find((t) => t.startsWith("Product")) ?? "")) return node;
        queue.push(node["@graph"], node.mainEntity, node.hasVariant);
      }
    }
  }
  return null;
}

function firstImage(value: unknown): string {
  const first = [value].flat()[0];
  if (typeof first === "string") return first;
  return isObject(first) ? firstImage(first.url ?? first.contentUrl) : "";
}

// Checked in order, so "denim jacket" is a jacket and "dress shoes" are shoes.
const WORDS: [RegExp, Category, string?][] = [
  [/\b(running shoes?|trainers?)\b/i, "SHOES", "running shoes"],
  [/\b(dress shoes?|oxfords?|derbys?|brogues?)\b(?!\s+(cloth|shirt|button))/i, "SHOES", "dress shoes"],
  [/\bsneakers?\b/i, "SHOES", "sneakers"],
  [/\b(boots?|chelseas?)\b/i, "SHOES", "boots"],
  [/\bloafers?\b/i, "SHOES", "loafers"],
  [/\b(sandals?|slides|flip.?flops?)\b/i, "SHOES", "sandals"],
  [/\b(shoes?|heels|flats|mules)\b/i, "SHOES", "shoes"],
  [/\b(rain ?coat|rain jacket|shell jacket)\b/i, "OUTERWEAR", "rain jacket"],
  [/\b(blazer|sport ?coat)\b/i, "OUTERWEAR", "blazer"],
  [/\bcardigan\b/i, "OUTERWEAR", "cardigan"],
  [/\b(overcoat|trench|peacoat|parka|coat)\b/i, "OUTERWEAR", "coat"],
  [/\b(jacket|bomber|windbreaker|puffer|anorak)\b/i, "OUTERWEAR", "jacket"],
  [/\b(vest|gilet)\b/i, "OUTERWEAR", "vest"],
  [/\bjeans?\b/i, "BOTTOM", "jeans"],
  [/\bchinos?\b/i, "BOTTOM", "chinos"],
  [/\bshorts\b/i, "BOTTOM", "shorts"],
  [/\b(joggers?|sweatpants|track ?pants)\b/i, "BOTTOM", "joggers"],
  [/\bskirt\b/i, "BOTTOM", "skirt"],
  [/\b(trousers?|pants|slacks|leggings)\b/i, "BOTTOM", "trousers"],
  [/\b(hoodie|hooded sweatshirt)\b/i, "TOP", "hoodie"],
  [/\b(sweater|jumper|pullover|sweatshirt|crewneck sweat)\b/i, "TOP", "sweater"],
  [/\bpolo\b/i, "TOP", "polo"],
  [/\b(tank|camisole)\b/i, "TOP", "tank top"],
  [/\b(t-?shirt|tee)s?\b/i, "TOP", "t-shirt"],
  [/\b(dress shirt|button.?(down|up)|oxford|shirt|blouse|henley)\b/i, "TOP", "dress shirt"],
];

/** Work out the category and type from words like "Men's Slim Selvedge Jeans". */
export function guessType(text: string): { category: Category | null; subtype: string } {
  for (const [pattern, category, subtype] of WORDS) if (pattern.test(text)) return { category, subtype: subtype ?? "" };
  for (const category of CATEGORIES) {
    const subtype = COMMON_TYPES[category].find((t) => text.toLowerCase().includes(t));
    if (subtype) return { category, subtype };
  }
  return { category: null, subtype: "" };
}

const COLORS = /\b((?:light|dark|off|navy|sky|forest|olive|heather|charcoal|stone|dusty|pale)[ -])?(black|white|gr[ae]y|navy|blue|indigo|green|olive|khaki|beige|cream|ivory|tan|camel|brown|burgundy|maroon|red|pink|purple|lavender|orange|rust|yellow|mustard|gold|silver|charcoal|stone|teal)\b/i;

/** Read a shop page. Null when it isn't about a product we can name. */
export function readProductPage(html: string, pageUrl: string): ProductDetails | null {
  const meta = metaTags(html);
  const product = productData(html);
  const title = clean(product?.name, 200) || clean(meta.get("og:title"), 200) || clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 200);
  // "Olive Hoodie | Men's | Shop" → "Olive Hoodie"
  const name = title.split(/\s+[|–—]\s+|\s+-\s+(?=[A-Z][\w'’&. ]*$)/)[0].trim().slice(0, 120);
  const type = guessType(`${name} ${clean(product?.category, 100)}`);
  // Homepages and "back soon" pages have titles too; only a product will do.
  const isProduct = product !== null || /product/i.test(meta.get("og:type") ?? "") || type.category !== null;
  if (!name || !isProduct) return null;

  const link = firstImage(product?.image) || meta.get("og:image:secure_url") || meta.get("og:image") || meta.get("twitter:image") || "";
  let image: string | null = null;
  try {
    if (link) image = new URL(decode(link), pageUrl).toString();
  } catch {
    // Not a usable address: do without the photo.
  }
  return {
    name,
    ...type,
    color: (clean(product?.color, 40) || name.match(COLORS)?.[0] || "").toLowerCase(),
    notes: clean(product?.description ?? meta.get("og:description") ?? meta.get("description"), 300),
    image,
  };
}
