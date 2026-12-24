"use client";

import type { DayWeather, Forecast, Sky } from "@/lib/weather";
import { describeWeather } from "@/lib/weather";
import { CloudIcon, RainIcon, SnowIcon, SunIcon } from "./ui/icons";
import { button } from "./ui/styles";
import { useForecast } from "./useForecast";

const ICON: Record<Sky, typeof SunIcon> = { clear: SunIcon, cloudy: CloudIcon, fog: CloudIcon, rain: RainIcon, storm: RainIcon, snow: SnowIcon };

/** One day at a glance: the sky, high and low, and rain if it's likely. `short`
 * leaves out all but the sky and the high. */
export function DayForecast({ day, unit, short = false }: { day: DayWeather; unit: Forecast["unit"]; short?: boolean }) {
  const Icon = ICON[day.sky];
  return (
    <span role="img" aria-label={describeWeather(day, unit)} className={`inline-flex items-center gap-1 tabular-nums ${short ? "text-sm" : "text-[0.9375rem]"}`}>
      <Icon className={short ? "size-4" : "size-4.5"} />
      <span className="font-semibold">{day.high}°</span>
      {!short && (
        <>
          <span>{day.low}°</span>
          {day.rain >= 30 && <span>{day.rain}% rain</span>}
        </>
      )}
    </span>
  );
}

/** On/off switch for Settings. */
export function WeatherSetting() {
  const { state, turnOn, turnOff } = useForecast();
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <span>{state === "blocked" ? "Location is blocked in your browser" : "Show the forecast"}</span>
      {state !== "unknown" && (
        <button type="button" onClick={() => (state === "on" ? turnOff() : void turnOn())} className={button("soft", "sm")}>
          {state === "on" ? "Turn off" : state === "blocked" ? "Try again" : "Turn on"}
        </button>
      )}
    </div>
  );
}
