"use client";

import { useOptimistic, useTransition } from "react";
import { setFavorite } from "@/lib/offline/saves";
import { StarIcon } from "./ui/icons";
import { useToast } from "./ui/Toast";

export function FavoriteButton({ id, name, favorite }: { id: string; name: string; favorite: boolean }) {
  const [shown, setShown] = useOptimistic(favorite);
  const [, startTransition] = useTransition();
  const toast = useToast();

  const toggle = () =>
    startTransition(async () => {
      setShown(!shown);
      const result = await setFavorite(id, !shown).catch(() => null);
      if (!result?.ok) toast({ message: result?.error ?? "Couldn't update favorites. Check your connection.", error: true });
    });

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={shown}
      aria-label={`Favorite ${name}`}
      className="group grid size-11 place-items-center"
    >
      <span className={`grid size-7 place-items-center rounded-full transition group-active:scale-90 ${shown ? "bg-ink text-bg" : "bg-bg/75 text-ink"}`}>
        <StarIcon filled={shown} className="size-4" />
      </span>
    </button>
  );
}
