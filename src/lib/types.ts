// SQLite has no enums, so `category` is a plain string checked against this list.
export const CATEGORIES = ["TOP", "BOTTOM", "OUTERWEAR", "SHOES"] as const;

export type Category = (typeof CATEGORIES)[number];

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

const LABELS: Record<Category, { one: string; many: string }> = {
  TOP: { one: "Top", many: "Tops" },
  BOTTOM: { one: "Bottom", many: "Bottoms" },
  OUTERWEAR: { one: "Outerwear", many: "Outerwear" },
  SHOES: { one: "Shoes", many: "Shoes" },
};

export const categoryLabel = (category: string) => (isCategory(category) ? LABELS[category].one : category);
export const categoryPlural = (category: string) => (isCategory(category) ? LABELS[category].many : category);

/** One-tap types offered on the item form; anything else can still be typed. */
export const COMMON_TYPES: Record<Category, string[]> = {
  TOP: ["t-shirt", "polo", "dress shirt", "sweater", "hoodie", "tank top"],
  BOTTOM: ["jeans", "chinos", "shorts", "trousers", "joggers", "skirt"],
  OUTERWEAR: ["jacket", "coat", "blazer", "rain jacket", "vest", "cardigan"],
  SHOES: ["sneakers", "boots", "loafers", "dress shoes", "sandals", "running shoes"],
};

/** What every item picture, card and picker needs. */
export type ItemSummary = {
  id: string;
  name: string;
  imagePath: string | null;
  category: string;
  subtype: string;
  /** In their own words. Colors the drawing of an item without a photo. */
  color?: string | null;
  /** Set while it can't be worn. */
  away?: string | null;
};

/** Why an item can't be worn right now. */
export const AWAY = { WASH: "In the wash", STORAGE: "Stored away" } as const;
export type Away = keyof typeof AWAY;
export const isAway = (value: unknown): value is Away => typeof value === "string" && Object.hasOwn(AWAY, value);

// Match strength is stored as a tier: 1 = best, 3 = okay.
export const MIN_TIER = 1;
export const MAX_TIER = 3;
const TIER_LABEL: Record<number, string> = { 1: "Best match", 2: "Good match", 3: "Okay match" };
export const tierLabel = (tier: number) => TIER_LABEL[tier] ?? "Match";

export function isValidTier(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= MIN_TIER && value <= MAX_TIER;
}

/** Items in the order they're worn: top, bottom, outerwear, shoes. */
export function headToToe<T extends { category: string }>(items: T[]): T[] {
  const rank = (i: T) => (CATEGORIES as readonly string[]).indexOf(i.category);
  return [...items].sort((a, b) => rank(a) - rank(b));
}

/** Group items by category in display order, skipping empty groups. */
export function groupByCategory<T extends { category: string }>(items: T[]) {
  return CATEGORIES.map((category) => ({
    category,
    label: categoryPlural(category),
    items: items.filter((i) => i.category === category),
  })).filter((g) => g.items.length > 0);
}
