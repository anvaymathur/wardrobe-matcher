import type { Metadata } from "next";
import { Page } from "@/app/_components/ui/Page";
import { WeekView } from "@/app/_components/WeekView";
import { getPlansForRange } from "@/lib/planner";
import { getToday } from "@/lib/today";
import { addDays, isValidKey, weekStartKey } from "@/lib/weekDates";

export const metadata: Metadata = { title: "Week" };

export default async function WeekPage({ searchParams }: { searchParams: Promise<{ start?: string }> }) {
  const [{ start }, today] = await Promise.all([searchParams, getToday()]);
  const week = weekStartKey(isValidKey(start) ? start : today);
  // The weeks either side come along, so the first swipe is instant.
  const plans = await getPlansForRange(addDays(week, -7), 3);
  return (
    <Page width="wide">
      <WeekView initialStart={week} serverToday={today} initialPlans={plans} />
    </Page>
  );
}
