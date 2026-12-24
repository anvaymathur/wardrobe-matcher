"use client";

import { useState, useTransition } from "react";
import { suggestOutfits } from "@/lib/actions/stylist";
import type { OutfitSuggestion } from "@/lib/ai/suggestOutfits";
import type { ItemSummary } from "@/lib/types";
import { ItemThumb } from "./ItemPhoto";
import { StylistPanel } from "./StylistPanel";
import { button, field } from "./ui/styles";

/** Asks the stylist for complete outfits, built around anything already picked. */
export function OutfitIdeas({ items, selected, weather, onUse }: { items: ItemSummary[]; selected: string[]; /** That day's forecast, for the stylist. */ weather?: string; onUse: (outfit: OutfitSuggestion) => void }) {
  const [brief, setBrief] = useState("");
  const [ideas, setIdeas] = useState<OutfitSuggestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [thinking, startTransition] = useTransition();
  const byId = new Map(items.map((i) => [i.id, i]));
  const picked = selected.filter((id) => byId.has(id));

  const ask = () =>
    startTransition(async () => {
      setError(null);
      const result = await suggestOutfits({ brief, weather, anchorItemIds: picked }).catch(() => null);
      if (result?.ok) setIdeas(result.data);
      else setError(result?.error ?? "The stylist couldn't be reached. Check your connection.");
    });

  return (
    <StylistPanel title="Want an idea?" intro={picked.length ? "Ideas will be built around what you've picked." : weather ? "Say what it's for, or just ask. It knows the forecast." : "Say what it's for, or just ask."} error={error}>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!thinking) ask();
        }}
      >
        <input value={brief} onChange={(e) => setBrief(e.target.value)} maxLength={200} aria-label="What's the occasion?" placeholder="Rainy office day" className={`${field} min-w-0`} />
        <button type="submit" disabled={thinking} className={button("line")}>
          {thinking ? "Thinking…" : ideas ? "Again" : "Suggest"}
        </button>
      </form>
      {ideas?.length === 0 && <p className="mt-3 text-muted">No complete outfit came out of that. Try another occasion, or add a few more items.</p>}
      {ideas && ideas.length > 0 && (
        <ul className="mt-4 flex flex-col gap-4">
          {ideas.map((idea) => {
            const on = idea.itemIds.length === selected.length && idea.itemIds.every((id) => selected.includes(id));
            return (
              <li key={idea.itemIds.join()}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold leading-tight">{idea.name}</p>
                    <p className="mt-0.5 leading-snug text-muted">{idea.reason}</p>
                  </div>
                  <button type="button" disabled={on} onClick={() => onUse(idea)} className={button("line", "sm")}>
                    {on ? "Picked" : "Use this"}
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {idea.itemIds.map((id) => {
                    const item = byId.get(id);
                    return item && <ItemThumb key={id} item={item} />;
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </StylistPanel>
  );
}
