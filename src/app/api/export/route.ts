import { getCurrentUserId } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

/** Everything someone has put in the app, as a file they can keep. */
export async function GET(): Promise<Response> {
  const userId = await getCurrentUserId();
  if (!userId) return new Response("Please sign in again.", { status: 401 });
  const where = { userId };
  const itemId = { select: { itemId: true } };
  const [items, matches, outfits, plans, collections] = await Promise.all([
    prisma.item.findMany({
      where,
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, category: true, subtype: true, color: true, notes: true, sourceUrl: true, imagePath: true, favorite: true, away: true, createdAt: true },
    }),
    prisma.pairing.findMany({ where, select: { itemAId: true, itemBId: true, tier: true } }),
    prisma.outfit.findMany({ where, select: { name: true, notes: true, createdAt: true, items: itemId } }),
    prisma.plannedDay.findMany({ where, orderBy: { date: "asc" }, select: { date: true, note: true, items: itemId } }),
    prisma.collection.findMany({ where, select: { name: true, items: itemId } }),
  ]);
  const flat = <T extends { items: { itemId: string }[] }>(rows: T[]) => rows.map((r) => ({ ...r, items: r.items.map((i) => i.itemId) }));
  const data = { exportedAt: new Date(), items, matches, outfits: flat(outfits), plans: flat(plans), collections: flat(collections) };
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="wardrobe-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
