import type { ReactNode } from "react";
import { dayNumber } from "@/lib/weekDates";

/** A few words about a day, on a scrap of that day's ticket. */
export const DayTag = ({ date, children }: { date: string; children: ReactNode }) => (
  <span data-day={dayNumber(date)} className="inline-block rounded bg-day px-2 py-0.5 font-semibold text-ticket-ink">
    {children}
  </span>
);
