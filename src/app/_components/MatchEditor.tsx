"use client";

import { useState, useTransition } from "react";
import { removeMatch, setMatch } from "@/lib/actions/pairings";
import { suggestMatches } from "@/lib/actions/stylist";
import type { MatchSuggestion } from "@/lib/ai/suggestMatches";
import { groupByCategory, MAX_TIER, tierLabel, type ItemSummary } from "@/lib/types";
import { ItemPhoto, ItemThumb } from "./ItemPhoto";
import { StylistPanel } from "./StylistPanel";
import { CheckIcon } from "./ui/icons";
import { Empty } from "./ui/Page";
import { button } from "./ui/styles";
import { useSave } from "./ui/useSave";

/** Tap an item to match it; tap its strength to step through best, good and
 * okay. Changes show at once and are undone if they don't save. */
export function MatchEditor({
  itemId,
  others,
  initialMatched,
}: {
  itemId: string;
  others: ItemSummary[];
  /** otherId → tier (1 is best). */
  initialMatched: Record<string, number>;
}) {
  const [matched, setMatched] = useState(initialMatched);
  const { save } = useSave();

  const change = (otherId: string, tier: number | undefined) => {
    const before = matched[otherId];
    const apply = (value: number | undefined) =>
      setMatched((prev) => {
        const next = { ...prev };
        if (value === undefined) delete next[otherId];
        else next[otherId] = value;
        return next;
      });
    apply(tier);
    save(() => (tier === undefined ? removeMatch(itemId, otherId) : setMatch(itemId, otherId, tier)), {
      onError: () => apply(before),
    });
  };

  if (others.length === 0) {
    return <Empty title="Nothing to match with yet">Matches go between types, like a top with a bottom. Add something of another type first.</Empty>;
  }

  // Matched items lead each group, but only as the page opened: re-sorting on
  // every tap would move tiles out from under your finger.
  const first = (i: ItemSummary) => (i.id in initialMatched ? initialMatched[i.id] : MAX_TIER + 1);
  const groups = groupByCategory([...others].sort((a, b) => first(a) - first(b)));

  return (
    <div className="flex flex-col gap-7">
      <MatchSuggestions itemId={itemId} others={others} matched={matched} onAdd={(s) => change(s.itemId, s.strength)} />
      {groups.map((group) => (
        <section key={group.category}>
          <h3 className="mb-2.5 font-medium text-muted">{group.label}</h3>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {group.items.map((item) => {
              const tier = matched[item.id];
              const on = tier !== undefined;
              return (
                <li key={item.id} className={`overflow-hidden rounded-2xl border-2 bg-surface transition-colors ${on ? "border-accent" : "border-line"}`}>
                  <button type="button" aria-pressed={on} onClick={() => change(item.id, on ? undefined : 1)} className="block w-full text-left">
                    <span className="relative block">
                      <ItemPhoto item={item} sizes="(min-width: 640px) 220px, 50vw" className="aspect-square" />
                      {on && (
                        <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-accent text-accent-ink">
                          <CheckIcon className="size-4" strokeWidth={2.5} />
                        </span>
                      )}
                    </span>
                    <span className="block truncate px-3 pt-2 font-medium leading-snug">{item.name}</span>
                    <span className="block truncate px-3 pb-2 text-sm text-muted">{item.subtype}</span>
                  </button>
                  {on && <Strength tier={tier} name={item.name} onChange={(t) => change(item.id, t)} />}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Strength({ tier, name, onChange }: { tier: number; name: string; onChange: (tier: number) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange((tier % MAX_TIER) + 1)}
      aria-label={`${name}: ${tierLabel(tier)}. Tap to change`}
      className="flex min-h-10 w-full items-center justify-between border-t border-line px-3 text-sm font-medium text-accent"
    >
      {tierLabel(tier)}
      <span aria-hidden className="flex gap-1">
        {Array.from({ length: MAX_TIER }, (_, i) => (
          <span key={i} className={`size-2 rounded-full border border-accent ${i <= MAX_TIER - tier ? "bg-accent" : ""}`} />
        ))}
      </span>
    </button>
  );
}

function MatchSuggestions({
  itemId,
  others,
  matched,
  onAdd,
}: {
  itemId: string;
  others: ItemSummary[];
  matched: Record<string, number>;
  onAdd: (s: MatchSuggestion) => void;
}) {
  const [ideas, setIdeas] = useState<MatchSuggestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [thinking, startTransition] = useTransition();
  const byId = new Map(others.map((o) => [o.id, o]));
  const open = ideas?.filter((s) => !(s.itemId in matched)) ?? [];

  const ask = () =>
    startTransition(async () => {
      setError(null);
      const result = await suggestMatches(itemId).catch(() => null);
      if (result?.ok) setIdeas(result.data);
      else setError(result?.error ?? "The stylist couldn't be reached. Check your connection.");
    });

  return (
    <StylistPanel
      title="Not sure what goes?"
      intro={ideas ? undefined : "The stylist can look at the photo and details and suggest a few."}
      error={error}
      action={
        <button type="button" onClick={ask} disabled={thinking} className={button("stylist", "sm")}>
          {thinking ? "Looking…" : ideas ? "Ask again" : "Suggest matches"}
        </button>
      }
    >
      {ideas?.length === 0 && <p className="text-muted">Nothing new stood out. A photo or description helps.</p>}
      {ideas && ideas.length > 0 && (
        <ul className="flex flex-col gap-3">
          {ideas.map((s) => {
            const other = byId.get(s.itemId);
            if (!other) return null;
            const added = s.itemId in matched;
            return (
              <li key={s.itemId} className="flex items-center gap-3">
                <ItemThumb item={other} size="size-14" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{other.name}</p>
                  <p className="text-sm leading-snug text-muted">{s.reason}</p>
                </div>
                <button type="button" disabled={added} onClick={() => onAdd(s)} className={button("soft", "sm")}>
                  {added ? "Added" : "Add"}
                </button>
              </li>
            );
          })}
          {open.length > 1 && (
            <li>
              <button type="button" onClick={() => open.forEach(onAdd)} className={`${button("quiet", "sm")} -ml-3`}>
                Add all {open.length}
              </button>
            </li>
          )}
        </ul>
      )}
    </StylistPanel>
  );
}
