import Link from "next/link";
import type { DayPlan } from "@/lib/planner";
import { dayName, monthDay } from "@/lib/weekDates";
import type { Forecast } from "@/lib/weather";
import { ItemThumb } from "./ItemPhoto";
import { DayForecast } from "./Weather";
import { CloseIcon, OutfitIcon, PlusIcon, SwapIcon, WashIcon } from "./ui/icons";
import { panel } from "./ui/styles";

export type SwapState = "off" | "source" | "target";

/** One day of the week view. Tapping it opens the day; while swapping, the whole
 * card becomes the thing to tap. */
export function WeekDay({
  date,
  isToday,
  isPast,
  plan,
  forecast,
  swap,
  onSwap,
  onClear,
  onSaveOutfit,
  onWash,
}: {
  date: string;
  isToday: boolean;
  isPast: boolean;
  plan: DayPlan | undefined;
  forecast: Forecast | null;
  swap: SwapState;
  /** Start a swap from this day, or finish/cancel the one under way. */
  onSwap: () => void;
  onClear: () => void;
  onSaveOutfit: () => void;
  /** Put what was worn that day in the wash. */
  onWash: () => void;
}) {
  const label = `${dayName(date)} ${monthDay(date)}`;
  const action = "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted hover:bg-raised hover:text-ink";
  return (
    <li className={`relative flex flex-col ${panel} ${isToday ? "!border-accent" : ""}`}>
      {swap !== "off" && (
        <button
          type="button"
          onClick={onSwap}
          className={`absolute -inset-px z-10 flex items-center justify-center rounded-2xl border-2 border-dashed ${swap === "source" ? "border-muted bg-bg/70" : "border-accent bg-accent/10"}`}
        >
          <span className={`rounded-xl px-3.5 py-2 text-sm font-semibold ${swap === "source" ? "bg-ink text-bg" : "bg-accent text-accent-ink"}`}>
            {swap === "source" ? "Cancel" : plan ? "Swap with this" : "Move here"}
          </span>
        </button>
      )}

      <Link href={`/week/${date}`} aria-label={`${plan ? "Edit" : "Plan"} ${label}`} className="flex flex-1 flex-col gap-3 p-3.5">
        <span className="flex items-baseline gap-1.5">
          <span className="font-display text-lg font-semibold leading-none">{dayName(date)}</span>
          <span className="text-sm text-muted">{monthDay(date)}</span>
          {isToday && <span className="text-sm font-semibold text-accent">Today</span>}
          {forecast?.days[date] && (
            <span className="ml-auto">
              <DayForecast day={forecast.days[date]} unit={forecast.unit} />
            </span>
          )}
        </span>
        {plan ? (
          <>
            {plan.items.length > 0 && (
              <span className="flex flex-wrap gap-2">
                {plan.items.map((item) => (
                  <ItemThumb key={item.id} item={item} size="size-20" />
                ))}
              </span>
            )}
            {plan.note && <span className="border-l-2 border-stitch/60 pl-2.5 text-sm leading-snug text-muted">{plan.note}</span>}
          </>
        ) : (
          <span className="flex h-20 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line text-sm font-medium text-muted">
            <PlusIcon className="size-4" /> Plan this day
          </span>
        )}
      </Link>

      {plan && (
        <div className="flex flex-wrap border-t border-line p-1">
          {!isPast && (
            <button type="button" onClick={onSwap} aria-label={`Swap ${label}`} className={action}>
              <SwapIcon className="size-4.5" /> Swap
            </button>
          )}
          {(isPast || isToday) && plan.items.some((i) => !i.away) && (
            <button type="button" onClick={onWash} aria-label={`Put the clothes from ${label} in the wash`} className={action}>
              <WashIcon className="size-4.5" /> Wash
            </button>
          )}
          {plan.items.length > 0 && (
            <button type="button" onClick={onSaveOutfit} aria-label={`Save ${label} as an outfit`} className={action}>
              <OutfitIcon className="size-4.5" /> Save
            </button>
          )}
          <button type="button" onClick={onClear} aria-label={`Clear ${label}`} className={`${action} ml-auto`}>
            <CloseIcon className="size-4.5" /> Clear
          </button>
        </div>
      )}
    </li>
  );
}
