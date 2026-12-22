"use server";

import { claimId, ownedItemIds } from "@/lib/input";
import { getPlansForRange, type DayPlan } from "@/lib/planner";
import { prisma } from "@/lib/prisma";
import { change, type ActionResult } from "@/lib/result";
import { readNote, requireDate, requireText, UserError, type PlanInput } from "@/lib/validate";
import { isValidKey, weekStartKey } from "@/lib/weekDates";

/** Save a day's items and note. With neither, the day is cleared. */
export async function savePlan(date: string, plan: PlanInput): Promise<ActionResult> {
  return change("Couldn't save the plan", async (userId) => {
    const day = requireDate(date);
    const itemIds = await ownedItemIds(userId, plan?.itemIds);
    const note = readNote(plan);

    if (itemIds.length === 0 && !note) {
      await prisma.plannedDay.deleteMany({ where: { userId, date: day } });
      return null;
    }
    const create = itemIds.map((itemId) => ({ itemId }));
    await prisma.plannedDay.upsert({
      where: { userId_date: { userId, date: day } },
      create: { userId, date: day, note, items: { create } },
      update: { note, items: { deleteMany: {}, create } },
    });
    return null;
  });
}

export async function clearPlan(date: string): Promise<ActionResult> {
  return change("Couldn't clear the day", async (userId) => {
    await prisma.plannedDay.deleteMany({ where: { userId, date: requireDate(date) } });
    return null;
  });
}

/** Swap two days. The whole plan moves, so notes travel with their outfit; if
 * only one day has a plan, it simply moves across. */
export async function swapPlans(dateA: string, dateB: string): Promise<ActionResult> {
  return change("Couldn't swap those days", async (userId) => {
    const [from, to] = [requireDate(dateA), requireDate(dateB)];
    if (from === to) return null;
    const rows = await prisma.plannedDay.findMany({
      where: { userId, date: { in: [from, to] } },
      select: { id: true, date: true },
    });
    const move = (id: string, date: string) => prisma.plannedDay.update({ where: { id }, data: { date } });
    const a = rows.find((r) => r.date === from);
    const b = rows.find((r) => r.date === to);

    if (a && b) {
      // (userId, date) is unique, so one row steps aside while they trade places.
      await prisma.$transaction([move(a.id, `swapping-${a.id}`), move(b.id, from), move(a.id, to)]);
    } else if (a) {
      await move(a.id, to);
    } else if (b) {
      await move(b.id, from);
    }
    return null;
  });
}

/** Plans for one week, loaded in the background while swiping. */
export async function loadWeekPlans(startKey: string): Promise<Record<string, DayPlan>> {
  if (!isValidKey(startKey)) return {};
  return getPlansForRange(startKey, 1);
}

/** Turn "don't repeat this week" on or off for an item. */
export async function setWeekBlock(date: string, itemId: string, blocked: boolean): Promise<ActionResult> {
  return change("Couldn't update that item", async (userId) => {
    const week = weekStartKey(requireDate(date));
    const [owned] = await ownedItemIds(userId, [itemId]);
    if (!owned) throw new UserError("That item no longer exists");
    const key = { userId, week, itemId: owned };
    if (blocked === true) {
      await prisma.plannedWeekBlock.upsert({ where: { userId_week_itemId: key }, create: key, update: {} });
    } else {
      await prisma.plannedWeekBlock.deleteMany({ where: key });
    }
    return null;
  });
}

/** Copy a planned day into Outfits. */
export async function savePlanAsOutfit(date: string, name: string, newId?: string): Promise<ActionResult<{ id: string }>> {
  return change("Couldn't save the outfit", async (userId) => {
    const day = await prisma.plannedDay.findUnique({
      where: { userId_date: { userId, date: requireDate(date) } },
      select: { items: { select: { itemId: true } } },
    });
    if (!day?.items.length) throw new UserError("Nothing is planned that day");
    const { id, done } = await claimId(userId, newId, (id) => prisma.outfit.findUnique({ where: { id }, select: { userId: true } }));
    if (id && done) return { id };
    return prisma.outfit.create({
      data: {
        id,
        name: requireText(name, 80, "Give the outfit a name"),
        userId,
        items: { create: day.items.map(({ itemId }) => ({ itemId })) },
      },
      select: { id: true },
    });
  });
}
