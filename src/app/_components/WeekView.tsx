"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { clearPlan, loadWeekPlans, savePlan, savePlanAsOutfit, swapPlans } from "@/lib/actions/planner";
import type { DayPlan } from "@/lib/planner";
import { addDays, dayName, monthDay, weekDays, weekLabel, weekStartKey, weekTitle } from "@/lib/weekDates";
import { ChevronLeftIcon, ChevronRightIcon } from "./ui/icons";
import { button } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";
import { useCarousel } from "./useCarousel";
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

  const arrow = "grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink";
  const title = weekTitle(week, thisWeek);

  return (
    <>
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="min-w-0" aria-live="polite">
          <h1 className="font-display text-[1.75rem] font-semibold leading-tight tracking-tight">{title}</h1>
          {title !== weekLabel(week) && <p className="text-muted">{weekLabel(week)}</p>}
        </div>
        <div className="flex items-center">
          {week !== thisWeek && (
            <button type="button" onClick={backToThisWeek} className={button("soft", "sm")}>
              This week
            </button>
          )}
          <button type="button" onClick={() => go(-1)} aria-label="Previous week" className={arrow}>
            <ChevronLeftIcon />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Next week" className={`${arrow} -mr-2.5`}>
            <ChevronRightIcon />
          </button>
        </div>
      </header>

      {swapFrom && (
        <div role="status" className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-raised py-2 pl-4 pr-2">
          <p>
            Swap <strong className="font-semibold">{dayName(swapFrom)}</strong> with which day? You can change weeks too.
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
                    plan={plans[date]}
                    swap={!swapFrom ? "off" : swapFrom === date ? "source" : "target"}
                    onSwap={() => swap(date)}
                    onClear={() => clear(date)}
                    onSaveOutfit={() => saveOutfit(date)}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
