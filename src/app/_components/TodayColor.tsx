"use client";

import { useEffect } from "react";
import { dayNumber } from "@/lib/weekDates";
import { useToday } from "./useToday";

/** Keeps the app in today's ticket color when it's left open past midnight. */
export function TodayColor({ serverToday }: { serverToday: string }) {
  const today = useToday(serverToday);
  useEffect(() => {
    document.documentElement.dataset.day = String(dayNumber(today));
  }, [today]);
  return null;
}
