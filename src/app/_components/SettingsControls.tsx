"use client";

import { useState } from "react";
import { setCookie } from "@/lib/cookies";
import { SWIPE_ACTIONS, type SwipeAction, type SwipeSettings } from "@/lib/swipe";

const THEMES = { light: "Light", dark: "Dark" } as const;
type Theme = keyof typeof THEMES;

function applyTheme(theme: Theme) {
  setCookie("theme", theme);
  document.documentElement.setAttribute("data-theme", theme); // no reload needed
}

export function ThemeToggle({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial);
  const choose = (next: Theme) => {
    setTheme(next);
    applyTheme(next);
  };
  return (
    <div className="flex rounded-xl bg-raised p-1">
      {(Object.keys(THEMES) as Theme[]).map((t) => (
        <button key={t} type="button" aria-pressed={theme === t} onClick={() => choose(t)} className={`min-h-9 rounded-lg px-4 text-sm font-medium ${theme === t ? "bg-surface shadow-sm" : "text-muted"}`}>
          {THEMES[t]}
        </button>
      ))}
    </div>
  );
}

export function SwipeSettingsForm({ initial }: { initial: SwipeSettings }) {
  const [settings, setSettings] = useState(initial);
  const choose = (side: "left" | "right", action: SwipeAction) => {
    setSettings((s) => ({ ...s, [side]: action }));
    setCookie(side === "left" ? "swipeLeft" : "swipeRight", action);
  };
  return (["right", "left"] as const).map((side) => (
    <label key={side} className="flex min-h-12 items-center justify-between gap-3">
      <span>Swipe {side}</span>
      <select value={settings[side]} onChange={(e) => choose(side, e.target.value as SwipeAction)} className="min-h-10 rounded-lg bg-raised px-3 font-medium outline-none">
        {Object.entries(SWIPE_ACTIONS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  ));
}

export function StylistPhotosToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 border-b border-line">
      <span>Let the stylist see item photos</span>
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => {
          setOn(e.target.checked);
          setCookie("stylistPhotos", e.target.checked ? "on" : "off");
        }}
        className="size-5 accent-accent"
      />
    </label>
  );
}
