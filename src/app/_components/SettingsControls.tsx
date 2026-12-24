"use client";

import { useState } from "react";
import { setCookie } from "@/lib/cookies";
import { chip } from "./ui/styles";
import { SWIPE_ACTIONS, type SwipeAction, type SwipeSettings } from "@/lib/swipe";
import { THEMES, type Theme } from "@/lib/theme";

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
    <div className="flex gap-1">
      {(Object.keys(THEMES) as Theme[]).map((t) => (
        <button key={t} type="button" aria-pressed={theme === t} onClick={() => choose(t)} className={chip(theme === t)}>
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
      <select value={settings[side]} onChange={(e) => choose(side, e.target.value as SwipeAction)} className="min-h-11 rounded-lg border border-line bg-surface px-2.5 font-medium outline-none focus:border-ink">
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
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3">
      <span>Let the stylist see item photos</span>
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => {
          setOn(e.target.checked);
          setCookie("stylistPhotos", e.target.checked ? "on" : "off");
        }}
        className="size-6"
      />
    </label>
  );
}
