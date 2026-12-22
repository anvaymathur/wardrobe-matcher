import { cookies } from "next/headers";
import { requireUserId } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

/** All collections, newest first, with an item count. */
export async function getCollections() {
  const rows = await prisma.collection.findMany({
    where: { userId: await requireUserId() },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, _count: { select: { items: true } } },
  });
  return rows.map(({ _count, ...c }) => ({ ...c, itemCount: _count.items }));
}

export async function getCollection(id: string) {
  const row = await prisma.collection.findFirst({
    where: { id, userId: await requireUserId() },
    select: { id: true, name: true, items: { select: { itemId: true } } },
  });
  return row && { id: row.id, name: row.name, itemIds: row.items.map((i) => i.itemId) };
}

/** The collection the closet is switched to, or null for everything. */
export async function getActiveCollection() {
  const id = (await cookies()).get("collection")?.value;
  if (!id || id === "all") return null;
  return prisma.collection.findFirst({
    where: { id, userId: await requireUserId() },
    select: { id: true, name: true },
  });
}
