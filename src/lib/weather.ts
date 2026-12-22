// Forecasts from Open-Meteo: free, no key, for non-commercial apps. The browser
// asks for them directly, with a location rounded to about 10 km.

export type DayWeather = { high: number; low: number; rain: number; sky: Sky };
export type Forecast = { unit: "F" | "C"; days: Record<string, DayWeather> };
export type Sky = "clear" | "cloudy" | "fog" | "rain" | "snow" | "storm";

/** WMO weather codes, grouped into what matters for getting dressed. */
export function skyFor(code: number): Sky {
  if (code <= 1) return "clear";
  if (code <= 3) return "cloudy";
  if (code <= 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "rain";
}

const LABEL: Record<Sky, string> = { clear: "clear", cloudy: "cloudy", fog: "foggy", rain: "rain", snow: "snow", storm: "storms" };

/** "41-55°F, rain (70% chance)" for a person or the stylist. */
export function describeWeather({ high, low, rain, sky }: DayWeather, unit: string): string {
  return `${low}-${high}°${unit}, ${LABEL[sky]}${rain >= 30 ? ` (${rain}% chance of rain or snow)` : ""}`;
}

export type Place = { lat: number; lon: number };

const rounded = (value: unknown, limit: number): number | null =>
  typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit ? Math.round(value * 10) / 10 : null;

export function roundPlace(lat: unknown, lon: unknown): Place | null {
  const [a, b] = [rounded(lat, 90), rounded(lon, 180)];
  return a === null || b === null ? null : { lat: a, lon: b };
}

export function forecastUrl({ lat, lon }: Place, unit: Forecast["unit"]): string {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    temperature_unit: unit === "F" ? "fahrenheit" : "celsius",
    timezone: "auto",
    forecast_days: "14",
  }).toString();
  return url.toString();
}

/** Read Open-Meteo's answer; days with missing numbers are skipped. */
export function readForecast(data: unknown, unit: Forecast["unit"]): Forecast {
  const daily = (data as { daily?: Record<string, unknown[]> } | null)?.daily ?? {};
  const at = (key: string, i: number) => (typeof daily[key]?.[i] === "number" ? (daily[key][i] as number) : null);
  const days: Forecast["days"] = {};
  (daily.time ?? []).forEach((date, i) => {
    const [high, low, code] = [at("temperature_2m_max", i), at("temperature_2m_min", i), at("weather_code", i)];
    if (typeof date !== "string" || high === null || low === null || code === null) return;
    days[date] = { high: Math.round(high), low: Math.round(low), rain: at("precipitation_probability_max", i) ?? 0, sky: skyFor(code) };
  });
  return { unit, days };
}
