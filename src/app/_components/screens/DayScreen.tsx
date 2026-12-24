import { DayPlanner } from "@/app/_components/DayPlanner";
import { Page, pageTitle } from "@/app/_components/ui/Page";
import type { Outfit } from "@/lib/outfits";
import type { DayPlan } from "@/lib/planner";
import type { ItemSummary } from "@/lib/types";
import { dayNumber, longDayName, monthDay, weekStartKey } from "@/lib/weekDates";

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
    for (const item of plans[day].items) (plannedOn[item.id] ??= []).push(day);
  }

  return (
    <Page
      title={
        <h1 data-day={dayNumber(date)} className={`w-fit rounded-lg bg-day px-3.5 pb-2.5 pt-2 text-ticket-ink ${pageTitle}`}>
          {longDayName(date)}, {monthDay(date)}
        </h1>
      }
      back={{ href: `/week?start=${weekStartKey(date)}`, label: "Week" }}
    >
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
