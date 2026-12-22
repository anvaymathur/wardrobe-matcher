// Shopping without a paid search service: the stylist decides what to look for,
// and we turn that into searches on real shops. The addresses are built here, so
// the model can't invent a product, a price or a link.

export type ShopSearch = {
  title: string;
  reason: string;
  links: { shop: string; url: string }[];
};

type Wanted = { title: string; query: string; maxPrice?: number; reason: string };

function address(base: string, params: Record<string, string | undefined>): string {
  const url = new URL(base);
  for (const [name, value] of Object.entries(params)) if (value) url.searchParams.set(name, value);
  return url.toString();
}

export function shopSearch({ title, query, maxPrice, reason }: Wanted): ShopSearch | null {
  const words = query.replace(/\s+/g, " ").trim().slice(0, 100);
  if (!words) return null;
  const price = maxPrice && maxPrice > 0 ? String(Math.round(maxPrice)) : undefined;
  return {
    title: title.trim().slice(0, 80) || words,
    reason: reason.trim().slice(0, 160),
    links: [
      { shop: "Google Shopping", url: address("https://www.google.com/search", { udm: "28", q: price ? `${words} under $${price}` : words }) },
      { shop: "eBay", url: address("https://www.ebay.com/sch/i.html", { _nkw: words, _udhi: price }) },
      { shop: "Poshmark", url: address("https://poshmark.com/search", { query: words }) },
    ],
  };
}
