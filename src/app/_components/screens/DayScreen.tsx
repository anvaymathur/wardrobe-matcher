import { DayPlanner } from "@/app/_components/DayPlanner";
import { Page } from "@/app/_components/ui/Page";
import type { Outfit } from "@/lib/outfits";
import type { DayPlan } from "@/lib/planner";
import type { ItemSummary } from "@/lib/types";
import { dayName, longDayName, monthDay, weekStartKey } from "@/lib/weekDates";

export function DayScreen({
  date,
  items,
  outfits,
  plans,
  matches,
  blocked,
}: {
  date: string;
  items: ItemSummary[];
  outfits: Outfit[];
  /** The whole week's plans. */
  plans: Record<string, DayPlan>;
  matches: Record<string, string[]>;
  blocked: string[];
}) {
  const plan = plans[date];
  const plannedOn: Record<string, string[]> = {};
  for (const day of Object.keys(plans).sort()) {
    if (day === date) continue;
    for (const item of plans[day].items) (plannedOn[item.id] ??= []).push(dayName(day));
  }

  return (
    <Page title={`${longDayName(date)}, ${monthDay(date)}`} back={{ href: `/week?start=${weekStartKey(date)}`, label: "Week" }}>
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
