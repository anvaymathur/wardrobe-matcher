import type { StylistUIMessage } from "@/lib/ai/stylistChat";
import { prisma } from "@/lib/prisma";
import type { Snapshot } from "./snapshot";

const CHATS = 30; // as many as the Stylist page lists

/** Collect a person's data for their phone to keep (server only). */
export async function readSnapshot(userId: string): Promise<Snapshot | null> {
  const where = { userId };
  const orderBy = { createdAt: "asc" } as const;
  const itemIds = { select: { itemId: true } };
  const [user, items, pairings, outfits, collections, plans, blocks, threads] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { email: true } }),
    prisma.item.findMany({
      where,
      orderBy,
      select: { id: true, name: true, category: true, subtype: true, color: true, notes: true, sourceUrl: true, imagePath: true, favorite: true, away: true, createdAt: true },
    }),
    prisma.pairing.findMany({ where, select: { itemAId: true, itemBId: true, tier: true } }),
    prisma.outfit.findMany({ where, orderBy, select: { id: true, name: true, notes: true, createdAt: true, items: itemIds } }),
    prisma.collection.findMany({ where, orderBy, select: { id: true, name: true, createdAt: true, items: itemIds } }),
    prisma.plannedDay.findMany({ where, orderBy: { date: "asc" }, select: { date: true, note: true, items: itemIds } }),
    prisma.plannedWeekBlock.findMany({ where, select: { week: true, itemId: true } }),
    prisma.chatThread.findMany({
      where: { userId, title: { not: null } },
      orderBy: { updatedAt: "desc" },
      take: CHATS,
      select: { id: true, title: true, updatedAt: true, messages: { orderBy: { position: "asc" }, select: { data: true } } },
    }),
  ]);
  if (!user) return null;

  const made = <T extends { createdAt: Date }>(row: T) => ({ ...row, createdAt: row.createdAt.toISOString() });
  const flat = <T extends { items: { itemId: string }[] }>({ items, ...row }: T) => ({ ...row, itemIds: items.map((i) => i.itemId) });
  return {
    userId,
    email: user.email,
    items: items.map(made),
    pairings,
    outfits: outfits.map((o) => flat(made(o))),
    collections: collections.map((c) => flat(made(c))),
    plans: plans.map(flat),
    blocks,
    threads: threads.map((t) => ({ id: t.id, title: t.title ?? "New chat", updatedAt: t.updatedAt.toISOString(), messages: t.messages.flatMap(readMessage) })),
  };
}

function readMessage({ data }: { data: string }): StylistUIMessage[] {
  try {
    return [JSON.parse(data) as StylistUIMessage];
  } catch {
    return []; // a corrupt row shouldn't take down the rest
  }
}
