import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DayScreen } from "@/app/_components/screens/DayScreen";
import { getItems } from "@/lib/items";
import { getOutfits } from "@/lib/outfits";
import { getMatchMap } from "@/lib/pairings";
import { getPlansForRange, getWeekBlocks } from "@/lib/planner";
import { isValidKey, longDayName, weekStartKey } from "@/lib/weekDates";

type Props = { params: Promise<{ date: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  return { title: isValidKey(date) ? longDayName(date) : "Day" };
}

export default async function PlanDayPage({ params }: Props) {
  const { date } = await params;
  if (!isValidKey(date)) notFound();
  const [items, outfits, plans, matches, blocked] = await Promise.all([
    getItems(),
    getOutfits(),
    getPlansForRange(weekStartKey(date), 1),
    getMatchMap(),
    getWeekBlocks(date),
  ]);
  return <DayScreen date={date} items={items} outfits={outfits} plans={plans} matches={matches} blocked={blocked} />;
}
