"use client";

import { useCallback, useEffect, useState } from "react";
import { forecastUrl, readForecast, roundPlace, type Forecast, type Place } from "@/lib/weather";

const KEY = "weather";
const HOUR = 60 * 60 * 1000;
// These countries use Fahrenheit; everywhere else uses Celsius.
const FAHRENHEIT = /-(US|LR|FM|MH|PW|BS|BZ|KY)$/;

type Saved = { place: Place; at: number; forecast: Forecast | null };

function load(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    return saved && roundPlace(saved.place?.lat, saved.place?.lon) ? saved : null;
  } catch {
    return null;
  }
}
function store(saved: Saved | null) {
  try {
    if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
    else localStorage.removeItem(KEY);
  } catch {
    // Private browsing: it just won't be remembered.
  }
}

async function fetchForecast(place: Place): Promise<Forecast> {
  const unit = FAHRENHEIT.test(navigator.language) ? "F" : "C";
  const res = await fetch(forecastUrl(place, unit), { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Weather returned ${res.status}`);
  return readForecast(await res.json(), unit);
}

const locate = () =>
  new Promise<Place | null>((done) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => done(roundPlace(coords.latitude, coords.longitude)),
      () => done(null),
      { maximumAge: 6 * HOUR, timeout: 10_000 },
    ),
  );

/**
 * The two-week forecast, once someone has turned weather on. The rough location
 * and the last forecast stay on this device, never on our server.
 */
export function useForecast() {
  // "unknown" until the browser has been checked, so nothing flashes.
  const [state, setState] = useState<"unknown" | "off" | "on" | "blocked">("unknown");
  const [forecast, setForecast] = useState<Forecast | null>(null);

  const refresh = useCallback(async (place: Place) => {
    try {
      const fresh = await fetchForecast(place);
      store({ place, at: Date.now(), forecast: fresh });
      setForecast(fresh);
    } catch (err) {
      console.warn("[weather]", err); // keep showing the last one
    }
  }, []);

  useEffect(() => {
    // After a tick, so the first render matches the server's.
    const timer = window.setTimeout(() => {
      const saved = load();
      setState(saved ? "on" : "off");
      if (!saved) return;
      setForecast(saved.forecast);
      if (!saved.forecast || Date.now() - saved.at > HOUR) void refresh(saved.place);
    });
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const turnOn = async () => {
    const place = "geolocation" in navigator ? await locate() : null;
    if (!place) return setState("blocked");
    store({ place, at: 0, forecast: null });
    setState("on");
    await refresh(place);
  };
  const turnOff = () => {
    store(null);
    setForecast(null);
    setState("off");
  };
  return { state, forecast, turnOn, turnOff };
}
