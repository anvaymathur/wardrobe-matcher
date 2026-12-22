"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { setAway } from "@/lib/actions/items";
import { clearPlan, loadWeekPlans, savePlan, savePlanAsOutfit, swapPlans } from "@/lib/actions/planner";
import type { DayPlan } from "@/lib/planner";
import { addDays, dayName, monthDay, weekDays, weekLabel, weekStartKey, weekTitle } from "@/lib/weekDates";
import { ChevronLeftIcon, ChevronRightIcon } from "./ui/icons";
import { button } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";
import { FillWeek } from "./FillWeek";
import { useCarousel } from "./useCarousel";
import { useForecast } from "./useForecast";
import { useToday } from "./useToday";
import { WeekDay } from "./WeekDay";

type Plans = Record<string, DayPlan>;

/** Put `plan` on `date`, or empty the day. */
const withDay = (plans: Plans, date: string, plan: DayPlan | undefined): Plans => {
  const next = { ...plans };
  if (plan) next[date] = plan;
  else delete next[date];
  return next;
};

/** The week planner. The weeks either side are already rendered, so moving
 * between them needs no page load; further ones are fetched as you go. */
export function WeekView({ initialStart, serverToday, initialPlans }: { initialStart: string; serverToday: string; initialPlans: Plans }) {
  const today = useToday(serverToday);
  const thisWeek = weekStartKey(today);
  const [week, setWeek] = useState(initialStart);
  const [plans, setPlans] = useState(initialPlans);
  const [swapFrom, setSwapFrom] = useState<string | null>(null);
  const loaded = useRef(new Set([addDays(initialStart, -7), initialStart, addDays(initialStart, 7)]));
  const { forecast } = useForecast();
  const toast = useToast();
  const { save } = useSave();

  /** Replace a week wholesale: merging couldn't remove days cleared elsewhere. */
  const loadWeek = async (start: string) => {
    const fresh = await loadWeekPlans(start);
    setPlans((prev) => {
      const rest = { ...prev };
      for (const day of weekDays(start)) delete rest[day];
      return { ...rest, ...fresh };
    });
  };

  const show = (start: string) => {
    setWeek(start);
    window.history.replaceState(null, "", start === thisWeek ? "/week" : `/week?start=${start}`);
    for (const wk of [addDays(start, -7), start, addDays(start, 7)]) {
      if (loaded.current.has(wk)) continue;
      loaded.current.add(wk);
      loadWeek(wk).catch(() => loaded.current.delete(wk)); // try again on a later swipe
    }
  };

  // Always the latest week, even for a swipe that lands before the next render.
  const current = useRef(initialStart);
  const { track, go, flush, handlers } = useCarousel((step) => {
    current.current = addDays(current.current, step * 7);
    flushSync(() => show(current.current));
  });
  const backToThisWeek = () => {
    flush();
    current.current = thisWeek;
    show(thisWeek);
  };

  const clear = (date: string) => {
    const plan = plans[date];
    if (!plan) return;
    setPlans((p) => withDay(p, date, undefined));
    const restore = () => setPlans((p) => withDay(p, date, plan));
    save(() => clearPlan(date), {
      onError: restore,
      onSuccess: () =>
        toast({
          message: `Cleared ${dayName(date)}`,
          undo: () => {
            restore();
            save(() => savePlan(date, { itemIds: plan.items.map((i) => i.id), note: plan.note ?? "" }), {
              onError: () => setPlans((p) => withDay(p, date, undefined)),
            });
          },
        }),
    });
  };

  const swap = (date: string) => {
    const from = swapFrom;
    setSwapFrom(from ? null : date);
    if (!from || from === date) return;
    const trade = () => setPlans((p) => withDay(withDay(p, from, p[date]), date, p[from]));
    trade();
    // Read both weeks back: one may not have been loaded when it was picked.
    const reload = () => [...new Set([from, date].map(weekStartKey))].forEach((wk) => void loadWeek(wk).catch(() => {}));
    save(() => swapPlans(from, date), {
      onSuccess: reload,
      onError: () => {
        trade();
        reload();
      },
    });
  };

  const saveOutfit = (date: string) =>
    save(() => savePlanAsOutfit(date, `${dayName(date)}, ${monthDay(date)}`), {
      onSuccess: ({ id }) => toast({ message: "Saved to outfits", link: { href: `/outfits/${id}/edit`, label: "Name it" } }),
    });

  // Only days still ahead, and only once the week's own plans are in.
  const empty = weekDays(week).filter((date) => date >= today && !plans[date]?.items.length && !plans[date]?.note);
  /** Shoes and outerwear don't need washing after every wear. */
  const wash = (date: string) => {
    const worn = plans[date]?.items.filter((i) => !i.away) ?? [];
    const washable = worn.filter((i) => i.category === "TOP" || i.category === "BOTTOM");
    const ids = (washable.length ? washable : worn).map((i) => i.id);
    const mark = (away: string | null) =>
      setPlans((p) =>
        Object.fromEntries(Object.entries(p).map(([day, plan]) => [day, { ...plan, items: plan.items.map((i) => (ids.includes(i.id) ? { ...i, away } : i)) }])),
      );
    mark("WASH");
    save(() => setAway(ids, "WASH"), {
      onError: () => mark(null),
      onSuccess: () =>
        toast({
          message: `${ids.length} ${ids.length === 1 ? "piece" : "pieces"} in the wash`,
          undo: () => {
            mark(null);
            save(() => setAway(ids, null), { onError: () => mark("WASH") });
          },
        }),
    });
  };

  const neighbour = "flex min-h-11 min-w-0 flex-1 items-center gap-0.5 text-sm text-muted hover:text-ink";

  return (
    <>
      <header className="flex min-h-11 items-center justify-between gap-3">
        <h1 aria-live="polite" className="font-display text-[1.75rem] font-semibold leading-tight tracking-tight">
          {weekTitle(week, thisWeek)}
        </h1>
        {week !== thisWeek && (
          <button type="button" onClick={backToThisWeek} className={button("soft", "sm")}>
            Back to this week
          </button>
        )}
      </header>

      {/* Naming the weeks on either side shows that the page carries on sideways,
          and gives a mouse something to click. */}
      <nav aria-label="Weeks" className="mb-2 flex items-center gap-3">
        <button type="button" onClick={() => go(-1)} aria-label={`Previous week, ${weekLabel(addDays(week, -7))}`} className={`${neighbour} -ml-1`}>
          <ChevronLeftIcon className="size-4" />
          <span className="truncate">{weekLabel(addDays(week, -7))}</span>
        </button>
        <span className="shrink-0 text-sm font-semibold">{weekLabel(week)}</span>
        <button type="button" onClick={() => go(1)} aria-label={`Next week, ${weekLabel(addDays(week, 7))}`} className={`${neighbour} -mr-1 justify-end`}>
          <span className="truncate">{weekLabel(addDays(week, 7))}</span>
          <ChevronRightIcon className="size-4" />
        </button>
      </nav>

      {swapFrom && (
        // Floats, so the days don't jump as it appears.
        <div role="status" className="fixed inset-x-4 bottom-[calc(var(--spacing-tabbar)+0.75rem)] z-30 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-line bg-surface py-2 pl-4 pr-2 shadow-lg sm:bottom-6">
          <p className="text-sm leading-snug">
            Swap <strong className="font-semibold">{dayName(swapFrom)}</strong> with which day? You can swipe to other weeks too.
          </p>
          <button type="button" onClick={() => setSwapFrom(null)} className={button("quiet", "sm")}>
            Cancel
          </button>
        </div>
      )}

      {/* The gutter lets neighbouring weeks slide past the page edge on phones. */}
      <div className="-mx-4 touch-pan-y overflow-hidden sm:mx-0" {...handlers}>
        <div ref={track} className="flex" style={{ transform: "translate3d(-100%, 0, 0)", willChange: "transform" }}>
          {[addDays(week, -7), week, addDays(week, 7)].map((start) => (
            <div key={start} inert={start !== week} className="w-full shrink-0 px-4 sm:px-px">
              <ul className="grid gap-3 sm:grid-cols-2">
                {weekDays(start).map((date) => (
                  <WeekDay
                    key={date}
                    date={date}
                    isToday={date === today}
                    isPast={date < today}
                    plan={plans[date]}
                    forecast={forecast}
                    swap={!swapFrom ? "off" : swapFrom === date ? "source" : "target"}
                    onSwap={() => swap(date)}
                    onClear={() => clear(date)}
                    onSaveOutfit={() => saveOutfit(date)}
                    onWash={() => wash(date)}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      {empty.length > 0 && !swapFrom && (
        <FillWeek key={week} empty={empty} forecast={forecast} onSaved={(days) => setPlans((p) => ({ ...p, ...days }))} />
      )}
    </>
  );
}
