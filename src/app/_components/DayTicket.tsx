import Link from "@/app/_components/ui/Link";
import type { DayPlan } from "@/lib/planner";
import type { Forecast } from "@/lib/weather";
import { dayNumber, longDayName, monthDay } from "@/lib/weekDates";
import { OutfitCollage } from "./OutfitCollage";
import { DayForecast } from "./Weather";
import { PlusIcon } from "./ui/icons";

/** A day as a cleaner's ticket: which day on the left, the clothes on the stub. */
export function DayTicket({ date, title, plan, forecast }: { date: string; title: string; plan: DayPlan | undefined; forecast: Forecast | null }) {
  const weather = forecast?.days[date];
  const dressed = plan && plan.items.length > 0;
  return (
    <Link href={`/week/${date}`} data-day={dayNumber(date)} aria-label={`${title}, ${longDayName(date)}: ${dressed ? plan.items.map((i) => i.name).join(", ") : "nothing planned"}`} className="block rounded-[0.625rem]">
      <span className="ticket flex [--stub:8.5rem]">
        <span className="flex min-w-0 flex-1 flex-col p-4 pr-3">
          <span className="text-[2rem] font-bold leading-none tracking-[-0.02em]">{title}</span>
          <span className="mt-1.5 font-medium">
            {longDayName(date)}, {monthDay(date)}
          </span>
          {weather && (
            <span className="mt-0.5">
              <DayForecast day={weather} unit={forecast.unit} />
            </span>
          )}
          <span className="mt-auto line-clamp-2 pt-3 text-[0.9375rem] leading-snug">
            {plan?.note || (dressed ? plan.items.map((i) => i.name).join(", ") : "Nothing planned yet")}
          </span>
        </span>
        <span className="w-(--stub) shrink-0 border-l-2 border-dashed border-ticket-ink/30 p-3">
          {dressed ? (
            <OutfitCollage items={plan.items} sizes="96px" eager />
          ) : (
            <span className="flex aspect-[4/5] flex-col items-center justify-center gap-1 rounded-md bg-ticket-ink text-white">
              <PlusIcon className="size-6" />
              <span className="font-semibold">Pick clothes</span>
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
