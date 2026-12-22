import { prisma } from "@/lib/prisma";
import { cleanIds, UserError } from "@/lib/validate";

// Checks on submitted ids that need the database. The rest are in validate.ts.

/** Narrow submitted ids to items the user owns, without duplicates. */
export async function ownedItemIds(userId: string, value: unknown): Promise<string[]> {
  const ids = cleanIds(value);
  if (ids.length === 0) return [];
  const rows = await prisma.item.findMany({ where: { userId, id: { in: ids } }, select: { id: true } });
  return rows.map((r) => r.id);
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/**
 * The browser picks the id of anything new, so a request that has to be sent
 * again doesn't add it twice. Returns the id to use, and whether this user
 * already has it.
 */
export async function claimId(
  userId: string,
  value: unknown,
  find: (id: string) => Promise<{ userId: string | null } | null>,
): Promise<{ id: string | undefined; done: boolean }> {
  if (value === undefined) return { id: undefined, done: false };
  if (typeof value !== "string" || !UUID.test(value)) throw new UserError("That couldn't be saved");
  const existing = await find(value);
  if (existing && existing.userId !== userId) throw new UserError("That couldn't be saved");
  return { id: value, done: existing !== null };
}
