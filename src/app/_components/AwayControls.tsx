"use client";

import { useOptimistic, useTransition } from "react";
import { setAway } from "@/lib/actions/items";
import { AWAY, type Away } from "@/lib/types";
import { BoxIcon, WashIcon } from "./ui/icons";
import { chip } from "./ui/styles";
import { useToast } from "./ui/Toast";

const ICON = { WASH: WashIcon, STORAGE: BoxIcon };

/** Mark an item as in the wash or stored. Tap again when it's back. */
export function AwayControls({ id, away }: { id: string; away: string | null }) {
  const [shown, setShown] = useOptimistic(away);
  const [, startTransition] = useTransition();
  const toast = useToast();

  const choose = (next: Away | null) =>
    startTransition(async () => {
      setShown(next);
      const result = await setAway([id], next).catch(() => null);
      if (!result?.ok) toast({ message: result?.error ?? "Couldn't update that. Check your connection.", error: true });
    });

  return (
    <div className="flex flex-wrap gap-2">
      {(Object.keys(AWAY) as Away[]).map((key) => {
        const Icon = ICON[key];
        const on = shown === key;
        return (
          <button key={key} type="button" aria-pressed={on} onClick={() => choose(on ? null : key)} className={chip(on)}>
            <Icon className="size-4.5" /> {AWAY[key]}
          </button>
        );
      })}
    </div>
  );
}
