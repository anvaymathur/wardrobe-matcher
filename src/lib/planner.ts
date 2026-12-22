import { requireUserId } from "@/lib/currentUser";
import { ITEM_SUMMARY } from "@/lib/items";
import { prisma } from "@/lib/prisma";
import { headToToe, type ItemSummary } from "@/lib/types";
import { addDays, weekStartKey } from "@/lib/weekDates";

export type DayPlan = { note: string | null; items: ItemSummary[] };

/** Plans for `weeks` weeks from `startKey`, as a date → plan map. One query, so
 * the carousel can hold several weeks at once. */
export async function getPlansForRange(startKey: string, weeks: number): Promise<Record<string, DayPlan>> {
  const rows = await prisma.plannedDay.findMany({
    // Day keys sort the same as text and as dates.
    where: { userId: await requireUserId(), date: { gte: startKey, lt: addDays(startKey, weeks * 7) } },
    select: { date: true, note: true, items: { select: { item: { select: ITEM_SUMMARY } } } },
  });
  return Object.fromEntries(rows.map((p) => [p.date, { note: p.note, items: headToToe(p.items.map((i) => i.item)) }]));
}

/** Items marked "don't repeat" for the week containing `date`. */
export async function getWeekBlocks(date: string): Promise<string[]> {
  const rows = await prisma.plannedWeekBlock.findMany({
    where: { userId: await requireUserId(), week: weekStartKey(date) },
    select: { itemId: true },
  });
  return rows.map((r) => r.itemId);
}

/** Every item on every planned day, for wear counts. */
export async function getWears(): Promise<{ itemId: string; date: string }[]> {
  const rows = await prisma.plannedDayItem.findMany({
    where: { plannedDay: { userId: await requireUserId() } },
    select: { itemId: true, plannedDay: { select: { date: true } } },
  });
  return rows.map((r) => ({ itemId: r.itemId, date: r.plannedDay.date }));
}
