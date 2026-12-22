import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DayPlanner } from "@/app/_components/DayPlanner";
import { Page } from "@/app/_components/ui/Page";
import { getItems } from "@/lib/items";
import { getOutfits } from "@/lib/outfits";
import { getMatchMap } from "@/lib/pairings";
import { getPlansForRange, getWeekBlocks } from "@/lib/planner";
import { dayName, isValidKey, longDayName, monthDay, weekStartKey } from "@/lib/weekDates";

type Props = { params: Promise<{ date: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  return { title: isValidKey(date) ? longDayName(date) : "Day" };
}

export default async function PlanDayPage({ params }: Props) {
  const { date } = await params;
  if (!isValidKey(date)) notFound();
  const week = weekStartKey(date);
  const [items, outfits, plans, matches, blocked] = await Promise.all([
    getItems(),
    getOutfits(),
    getPlansForRange(week, 1),
    getMatchMap(),
    getWeekBlocks(date),
  ]);

  const plan = plans[date];
  const plannedOn: Record<string, string[]> = {};
  for (const day of Object.keys(plans).sort()) {
    if (day === date) continue;
    for (const item of plans[day].items) (plannedOn[item.id] ??= []).push(dayName(day));
  }

  return (
    <Page title={`${longDayName(date)}, ${monthDay(date)}`} back={{ href: `/week?start=${week}`, label: "Week" }}>
      <DayPlanner
        date={date}
        items={items}
        outfits={outfits}
        initial={plan ? { itemIds: plan.items.map((i) => i.id), note: plan.note ?? "" } : null}
        matches={matches}
        plannedOn={plannedOn}
        initialBlocked={blocked}
      />
    </Page>
  );
}
