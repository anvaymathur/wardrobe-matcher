"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { clearPlan, loadWeekPlans, savePlan, savePlanAsOutfit, setAway, swapPlans } from "@/lib/offline/saves";
import type { DayPlan } from "@/lib/planner";
import { addDays, dayName, longDayName, monthDay, weekDays, weekLabel, weekStartKey, weekTitle } from "@/lib/weekDates";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, OutfitIcon, SwapIcon, WashIcon } from "./ui/icons";
import { pageTitle } from "./ui/Page";
import { Sheet } from "./ui/Sheet";
import { button, floating, iconButton } from "./ui/styles";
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
  // Opened from the phone's copy, newer plans arrive while this is on screen.
  const [given, setGiven] = useState(initialPlans);
  if (given !== initialPlans) {
    setGiven(initialPlans);
    const from = addDays(initialStart, -7);
    const to = addDays(initialStart, 14);
    setPlans((prev) => ({ ...Object.fromEntries(Object.entries(prev).filter(([date]) => date < from || date >= to)), ...initialPlans }));
  }
  const [more, setMore] = useState<string | null>(null);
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

  const act = (task: (date: string) => void) => () => {
    if (more) task(more);
    setMore(null);
  };
  const action = "flex min-h-13 w-full items-center gap-3 rounded-lg px-2 text-left text-lg font-medium hover:bg-raised";
  const planMore = more ? plans[more] : undefined;

  return (
    <>
      <header className="mb-3 flex items-center sm:mb-5 justify-between gap-3">
        <div>
          <h1 aria-live="polite" className={pageTitle}>
            {weekTitle(week, thisWeek)}
          </h1>
          <p className="mt-1 text-muted">{weekLabel(week)}</p>
        </div>
        <nav aria-label="Weeks" className="-mr-2 flex items-center">
          {week !== thisWeek && (
            <button type="button" onClick={backToThisWeek} className={`${button("soft", "sm")} mr-1`}>
              Today
            </button>
          )}
          <button type="button" onClick={() => go(-1)} aria-label={`Previous week, ${weekLabel(addDays(week, -7))}`} className={iconButton}>
            <ChevronLeftIcon className="size-6" />
          </button>
          <button type="button" onClick={() => go(1)} aria-label={`Next week, ${weekLabel(addDays(week, 7))}`} className={iconButton}>
            <ChevronRightIcon className="size-6" />
          </button>
        </nav>
      </header>

      {swapFrom && (
        // Floats, so the days don't jump as it appears.
        <div role="status" className={`fixed inset-x-4 z-30 mx-auto flex max-w-md items-center justify-between gap-3 py-2 pl-4 pr-2 ${floating}`}>
          <p className="leading-snug">
            Tap the day to swap {longDayName(swapFrom)} with. Other weeks work too.
          </p>
          <button type="button" onClick={() => setSwapFrom(null)} className={button("quiet", "sm")}>
            Cancel
          </button>
        </div>
      )}

      {/* The gutter lets neighbouring weeks slide past the page edge on phones. */}
      <div className="-mx-4 touch-pan-y overflow-hidden sm:-mx-1" {...handlers}>
        <div ref={track} className="flex" style={{ transform: "translate3d(-100%, 0, 0)", willChange: "transform" }}>
          {[addDays(week, -7), week, addDays(week, 7)].map((start) => (
            <div key={start} inert={start !== week} className="w-full shrink-0 px-4 sm:px-1">
              <ul className="grid gap-2 py-1 lg:grid-cols-7 lg:gap-3">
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
                    onMore={() => setMore(date)}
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

      <Sheet open={more !== null} onClose={() => setMore(null)} title={more && `${longDayName(more)}, ${monthDay(more)}`}>
        <ul className="-mx-2">
          {more && more >= today && (
            <li>
              <button type="button" onClick={act(swap)} className={action}>
                <SwapIcon /> Swap with another day
              </button>
            </li>
          )}
          {more && more <= today && planMore?.items.some((i) => !i.away) && (
            <li>
              <button type="button" onClick={act(wash)} className={action}>
                <WashIcon /> Put these in the wash
              </button>
            </li>
          )}
          {planMore && planMore.items.length > 0 && (
            <li>
              <button type="button" onClick={act(saveOutfit)} className={action}>
                <OutfitIcon /> Save as an outfit
              </button>
            </li>
          )}
          <li>
            <button type="button" onClick={act(clear)} className={action}>
              <CloseIcon /> Clear this day
            </button>
          </li>
        </ul>
      </Sheet>
    </>
  );
}
