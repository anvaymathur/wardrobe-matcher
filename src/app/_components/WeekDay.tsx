import Link from "@/app/_components/ui/Link";
import type { DayPlan } from "@/lib/planner";
import { dayName, dayNumber, monthDay } from "@/lib/weekDates";
import type { Forecast } from "@/lib/weather";
import { ItemPhoto } from "./ItemPhoto";
import { DayForecast } from "./Weather";
import { MoreIcon, PlusIcon } from "./ui/icons";
import { iconButton } from "./ui/styles";

export type SwapState = "off" | "source" | "target";

/** One day of the week: its ticket, then the clothes. The ticket is filled in
 * once the day is planned, and punched once it's over. Tapping opens the day;
 * while swapping, the whole day becomes the thing to tap. */
export function WeekDay({
  date,
  isToday,
  isPast,
  plan,
  forecast,
  swap,
  onSwap,
  onMore,
}: {
  date: string;
  isToday: boolean;
  isPast: boolean;
  plan: DayPlan | undefined;
  forecast: Forecast | null;
  swap: SwapState;
  /** Finish or cancel the swap under way. */
  onSwap: () => void;
  onMore: () => void;
}) {
  const label = `${dayName(date)} ${monthDay(date)}`;
  const weather = forecast?.days[date];
  const bare = isPast && !plan; // nothing to see or do: keep it short on phones
  return (
    <li data-day={dayNumber(date)} className="relative flex items-stretch lg:flex-col">
      {swap !== "off" && (
        <button
          type="button"
          onClick={onSwap}
          className={`absolute -inset-1 z-10 flex items-center justify-end rounded-xl border-2 pr-2 lg:justify-center lg:pr-0 border-dashed border-ink ${swap === "source" ? "bg-bg/80" : "bg-bg/60"}`}
        >
          <span className={`rounded-full px-4 py-2 font-semibold ${swap === "source" ? "bg-raised text-ink" : "bg-ink text-bg"}`}>
            {swap === "source" ? "Cancel" : plan ? "Swap with this" : "Move here"}
          </span>
        </button>
      )}

      <Link href={`/week/${date}`} aria-label={`${plan ? "Edit" : "Plan"} ${label}`} className="flex min-w-0 flex-1 items-stretch gap-3 rounded-lg lg:flex-col">
        <span
          className={`relative flex w-[4.75rem] shrink-0 flex-col rounded-lg border-2 border-day p-2 pl-2.5 transition-colors duration-300 lg:min-h-22 lg:w-full lg:p-3 ${plan ? "bg-day text-ticket-ink" : ""} ${isPast ? "opacity-60" : ""} ${bare ? "" : "min-h-[4.875rem]"}`}
        >
          <span className="text-xl font-bold leading-none">{dayName(date)}</span>
          <span className={`mt-1 text-sm font-medium leading-none tabular-nums ${bare ? "max-lg:hidden" : ""}`}>{isToday ? "Today" : monthDay(date)}</span>
          {isPast && plan && <span aria-hidden className="absolute right-2 top-2 size-2.5 rounded-full bg-bg" />}
          {weather && !bare && (
            <span className="mt-auto pt-1 leading-none">
              <DayForecast day={weather} unit={forecast.unit} short />
            </span>
          )}
        </span>

        {plan ? (
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 lg:justify-start">
            {plan.items.length > 0 && (
              <span className="flex gap-1 lg:grid lg:grid-cols-2">
                {plan.items.map((item) => (
                  <ItemPhoto key={item.id} item={item} sizes="96px" className="aspect-[4/5] min-w-0 max-w-[3.9rem] flex-1 rounded-md lg:max-w-none" />
                ))}
              </span>
            )}
            {plan.note && <span className="line-clamp-2 text-[0.9375rem] leading-snug text-muted lg:line-clamp-4">{plan.note}</span>}
          </span>
        ) : (
          <span className={`flex flex-1 items-center gap-1.5 font-medium text-muted lg:min-h-24 lg:justify-center lg:rounded-lg ${isPast ? "" : "lg:bg-raised"}`}>
            {isPast ? "Nothing planned" : <><PlusIcon className="size-4.5" /> Plan</>}
          </span>
        )}
      </Link>

      {plan && (
        <button type="button" onClick={onMore} aria-label={`More for ${label}`} className={`${iconButton} -mr-2 self-center lg:absolute lg:right-1 lg:top-1 lg:mr-0 lg:text-ticket-ink lg:hover:bg-transparent`}>
          <MoreIcon />
        </button>
      )}
    </li>
  );
}
