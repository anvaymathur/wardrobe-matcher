"use client";

import { useState, useTransition } from "react";
import { savePlan } from "@/lib/offline/saves";
import { planEmptyDays, type FilledDay } from "@/lib/actions/stylist";
import type { DayPlan } from "@/lib/planner";
import { describeWeather, type Forecast } from "@/lib/weather";
import { longDayName, monthDay } from "@/lib/weekDates";
import { ItemThumb } from "./ItemPhoto";
import { useOnline } from "./offline/useLocal";
import { StylistIcon } from "./ui/icons";
import { Sheet } from "./ui/Sheet";
import { button, field } from "./ui/styles";
import { useToast } from "./ui/Toast";

/** Ideas for the week's empty days. Nothing is saved until you say so. */
export function FillWeek({ empty, forecast, onSaved }: { empty: string[]; forecast: Forecast | null; onSaved: (days: Record<string, DayPlan>) => void }) {
  const [open, setOpen] = useState(false);
  const [wish, setWish] = useState("");
  const [ideas, setIdeas] = useState<FilledDay[] | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [thinking, startThinking] = useTransition();
  const [saving, startSaving] = useTransition();
  const toast = useToast();
  const online = useOnline();

  const close = () => {
    setOpen(false);
    setIdeas(null);
    setSkipped([]);
    setError(null);
  };
  const ask = () =>
    startThinking(async () => {
      setError(null);
      const days = empty.map((date) => {
        const day = forecast?.days[date];
        return { date, weather: day && describeWeather(day, forecast.unit) };
      });
      const result = await planEmptyDays({ days, wish }).catch(() => null);
      setSkipped([]);
      if (result?.ok) setIdeas(result.data);
      else setError(result?.error ?? "The stylist couldn't be reached. Check your connection.");
    });

  const chosen = ideas?.filter((i) => !skipped.includes(i.date)) ?? [];
  const saveAll = () =>
    startSaving(async () => {
      const saved: Record<string, DayPlan> = {};
      for (const { date, items } of chosen) {
        const result = await savePlan(date, { itemIds: items.map((i) => i.id) }).catch(() => null);
        if (result?.ok) saved[date] = { note: null, items };
      }
      const count = Object.keys(saved).length;
      onSaved(saved);
      if (count < chosen.length) setError(`${count} of ${chosen.length} days saved. Check your connection and try the rest again.`);
      else {
        close();
        toast({ message: `Planned ${count} ${count === 1 ? "day" : "days"}` });
      }
    });

  return (
    <>
      <button type="button" hidden={!online} onClick={() => setOpen(true)} className={`${button("soft")} mt-4 w-full`}>
        <StylistIcon className="size-4.5 text-stitch" /> Ideas for the {empty.length === 1 ? "empty day" : `${empty.length} empty days`}
      </button>
      <Sheet
        open={open}
        onClose={close}
        title="Fill the empty days"
        footer={
          ideas && ideas.length > 0 ? (
            <button type="button" onClick={saveAll} disabled={saving || thinking || chosen.length === 0} className={`${button()} w-full`}>
              {saving ? "Saving…" : `Plan ${chosen.length} ${chosen.length === 1 ? "day" : "days"}`}
            </button>
          ) : undefined
        }
      >
        <form
          className="flex gap-2 pt-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (!thinking) ask();
          }}
        >
          <input value={wish} onChange={(e) => setWish(e.target.value)} maxLength={200} aria-label="Anything coming up?" placeholder="Office, dinner on Friday" className={`${field} min-w-0`} />
          <button type="submit" disabled={thinking} className={button("stylist")}>
            {thinking ? "Thinking…" : ideas ? "Again" : "Suggest"}
          </button>
        </form>
        <p className="mt-2 text-sm text-muted">
          {ideas ? `${ideas.length < empty.length && ideas.length > 0 ? `Found outfits for ${ideas.length} of ${empty.length} days. ` : ""}Untick any day you'd rather plan yourself.` : `Say what's coming up, or just ask.${forecast ? " It uses the forecast." : ""} You'll see everything before it's saved.`}
        </p>
        {error && (
          <p role="alert" className="mt-3 font-medium text-danger">
            {error}
          </p>
        )}
        {ideas?.length === 0 && <p className="mt-4">It couldn&apos;t put together full outfits. Try again, or add a few more items.</p>}
        <ul className="mt-4 flex flex-col divide-y divide-line">
          {ideas?.map((idea) => (
            <li key={idea.date} className="py-3">
              <label className="flex cursor-pointer items-start justify-between gap-3">
                <span>
                  <span className="font-medium">{longDayName(idea.date)}</span> <span className="text-sm text-muted">{monthDay(idea.date)}</span>
                  <span className="block text-sm leading-snug text-muted">{idea.reason}</span>
                </span>
                <input
                  type="checkbox"
                  checked={!skipped.includes(idea.date)}
                  onChange={(e) => setSkipped((s) => (e.target.checked ? s.filter((d) => d !== idea.date) : [...s, idea.date]))}
                  className="mt-0.5 size-5 shrink-0 accent-accent"
                />
              </label>
              <div className={`mt-2 flex gap-2 ${skipped.includes(idea.date) ? "opacity-40" : ""}`}>
                {idea.items.map((item) => (
                  <ItemThumb key={item.id} item={item} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
