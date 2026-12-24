"use client";

import { useState } from "react";
import { planOutfit } from "@/lib/offline/saves";
import { addDays, longDayName, monthDay, weekStartKey } from "@/lib/weekDates";
import { DayTag } from "./ui/DayTag";
import { CalendarIcon } from "./ui/icons";
import { Sheet } from "./ui/Sheet";
import { button } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";

const DAYS = 14;

/** Put a saved outfit on one of the next two weeks' days. */
export function PlanOutfitButton({ outfitId, today, planned }: { outfitId: string; today: string; /** date → what's there now */ planned: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  const { save, saving } = useSave();
  const toast = useToast();

  const plan = (date: string) =>
    save(() => planOutfit(outfitId, date), {
      onSuccess: () => {
        setOpen(false);
        toast({ message: `Planned for ${longDayName(date)}`, link: { href: `/week?start=${weekStartKey(date)}`, label: "See week" } });
      },
    });

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${button()} max-sm:w-full`}>
        <CalendarIcon  /> Wear it on…
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Wear it on">
        <ul className="-mx-2">
          {Array.from({ length: DAYS }, (_, i) => addDays(today, i)).map((date, i) => (
            <li key={date}>
              <button type="button" disabled={saving} onClick={() => plan(date)} className="flex min-h-13 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-raised disabled:opacity-50">
                <span className="shrink-0">
                  <DayTag date={date}>{i === 0 ? "Today" : i === 1 ? "Tomorrow" : longDayName(date)}</DayTag> <span className="ml-1 text-muted">{monthDay(date)}</span>
                </span>
                {planned[date] && <span className="ml-auto truncate text-[0.9375rem] text-muted">Replaces {planned[date]}</span>}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
