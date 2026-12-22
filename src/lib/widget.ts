import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { ITEM_SUMMARY } from "@/lib/items";
import { headToToe, type ItemSummary } from "@/lib/types";
import { addDays, todayKey } from "@/lib/weekDates";

// A widget or calendar can't sign in, so it uses a private address instead: a
// long random token that only shows planned outfits, and nothing else. We keep
// just a hash of it, and making a new one (or turning it off) kills the old one.

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Make a new token, replacing any earlier one. It can't be shown again. */
export async function createWidgetToken(userId: string): Promise<string> {
  const token = randomBytes(24).toString("base64url");
  const data = { tokenHash: hash(token), createdAt: new Date() };
  await prisma.widgetLink.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  return token;
}

/** Whose link this is, or null if it's wrong or has been turned off. */
export async function widgetOwner(token: string): Promise<string | null> {
  if (!/^[\w-]{32}$/.test(token)) return null;
  const link = await prisma.widgetLink.findUnique({ where: { tokenHash: hash(token) }, select: { userId: true } });
  return link?.userId ?? null;
}

export async function getWidgetLink(userId: string) {
  return prisma.widgetLink.findUnique({ where: { userId }, select: { createdAt: true } });
}

export type WidgetDay = { date: string; note: string | null; items: ItemSummary[] };

export async function widgetDays(userId: string, from: string, days: number): Promise<WidgetDay[]> {
  const rows = await prisma.plannedDay.findMany({
    where: { userId, date: { gte: from, lt: addDays(from, days) } },
    orderBy: { date: "asc" },
    select: { date: true, note: true, items: { select: { item: { select: ITEM_SUMMARY } } } },
  });
  return rows.map((r) => ({ date: r.date, note: r.note, items: headToToe(r.items.map((i) => i.item)) }));
}

const EVENING = 20; // from 8pm, tomorrow's outfit is the useful one

/** The day a widget should show right now, for someone in `timeZone`. */
export function widgetDate(timeZone: string | undefined, now = new Date()): { date: string; label: "Today" | "Tomorrow" } {
  const today = todayKey(timeZone, now);
  let hour = 0;
  try {
    hour = Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(now));
  } catch {
    // Unknown time zone: stay on today.
  }
  return hour >= EVENING ? { date: addDays(today, 1), label: "Tomorrow" } : { date: today, label: "Today" };
}
