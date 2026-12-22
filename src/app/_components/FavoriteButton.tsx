"use client";

import { useOptimistic, useTransition } from "react";
import { setFavorite } from "@/lib/actions/items";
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
      className={`grid size-10 place-items-center rounded-full bg-black/45 backdrop-blur-sm transition active:scale-90 ${shown ? "text-amber-300" : "text-white"}`}
    >
      <StarIcon filled={shown} />
    </button>
  );
}
