"use client";

import { useMemo, useState } from "react";
import Link from "@/app/_components/ui/Link";
import { useRouter } from "next/navigation";
import { createOutfit } from "@/lib/offline/saves";
import { categoryLabel as catLabel, type ItemSummary as Item } from "@/lib/types";
import { ItemPhoto } from "./ItemPhoto";
import { Swipeable } from "./Swipeable";
import { Empty } from "./ui/Page";
import { button, chip } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";

type Pairing = { itemAId: string; itemBId: string; tier: number };

// Head-to-toe display order.
const DISPLAY_ORDER = ["OUTERWEAR", "TOP", "BOTTOM", "SHOES"] as const;
type Mode = "smart" | "random";
type Picks = Record<string, string | null>;
const pickRandom = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function Shuffler({ items, pairings }: { items: Item[]; pairings: Pairing[] }) {
  const byCat = useMemo(() => {
    const m: Record<string, Item[]> = { TOP: [], BOTTOM: [], SHOES: [], OUTERWEAR: [] };
    for (const it of items) (m[it.category] ??= []).push(it);
    return m;
  }, [items]);
  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // partnerId -> list of {id, tier}
  const partners = useMemo(() => {
    const m = new Map<string, { id: string; tier: number }[]>();
    const add = (a: string, b: string, tier: number) => {
      const list = m.get(a) ?? [];
      list.push({ id: b, tier });
      m.set(a, list);
    };
    for (const p of pairings) {
      add(p.itemAId, p.itemBId, p.tier);
      add(p.itemBId, p.itemAId, p.tier);
    }
    return m;
  }, [pairings]);

  /** Roll new picks, keeping locked ones. */
  const roll = (mode: Mode, included: Set<string>, locked: Set<string>, prev: Picks): Picks => {
    const next: Picks = {};
    const order = DISPLAY_ORDER.filter((c) => included.has(c));
    const anchor = included.has("TOP") ? "TOP" : order[0];
    for (const cat of [...order].sort((a, b) => Number(b === anchor) - Number(a === anchor))) {
      if (locked.has(cat) && prev[cat]) {
        next[cat] = prev[cat];
        continue;
      }
      const pool = byCat[cat] ?? [];
      if (mode === "smart" && cat !== anchor && next[anchor]) {
        const parts = (partners.get(next[anchor]!) ?? []).filter((pt) => itemById.get(pt.id)?.category === cat);
        if (parts.length) {
          // Stronger matches come up more often (tier 1 → 3×, tier 3 → 1×).
          next[cat] = pickRandom(parts.flatMap((pt) => Array<string>(4 - pt.tier).fill(pt.id)));
          continue;
        }
      }
      next[cat] = pool.length ? pickRandom(pool).id : null;
    }
    return next;
  };

  const [mode, setMode] = useState<Mode>("smart");
  const [included, setIncluded] = useState<Set<string>>(new Set(["TOP", "BOTTOM"]));
  const [locked, setLocked] = useState<Set<string>>(new Set());
  // Empty until the first shuffle: random picks would differ between the server and the browser.
  const [current, setCurrent] = useState<Picks>({});
  const router = useRouter();
  const toast = useToast();
  const { save, saving } = useSave();

  const shuffle = (nextMode = mode, nextIncluded = included) =>
    setCurrent((prev) => roll(nextMode, nextIncluded, locked, prev));

  const toggled = (set: Set<string>, key: string) => {
    const next = new Set(set);
    if (!next.delete(key)) next.add(key);
    return next;
  };

  const shownCats = DISPLAY_ORDER.filter((c) => included.has(c));
  const selectedIds = shownCats.map((c) => current[c]).filter(Boolean) as string[];

  const saveOutfit = () => {
    if (selectedIds.length === 0) return;
    save(() => createOutfit({ name: `Shuffle, ${new Date().toLocaleDateString()}`, itemIds: selectedIds }), {
      onSuccess: ({ id }) => {
        toast({ message: "Outfit saved" });
        router.push(`/outfits/${id}`);
      },
    });
  };

  if (items.length === 0) {
    return <Empty title="Nothing to shuffle yet">Add some clothes to your closet, then come back.</Empty>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {(["smart", "random"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              shuffle(m);
            }}
            className={chip(mode === m)}
          >
            {m === "smart" ? "Smart" : "Random"}
          </button>
        ))}
        {DISPLAY_ORDER.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={included.has(c)}
            onClick={() => {
              const next = toggled(included, c);
              setIncluded(next);
              shuffle(mode, next);
            }}
            className={chip(included.has(c))}
          >
            {catLabel(c)}
          </button>
        ))}
      </div>

      <Swipeable onSwipeLeft={() => shuffle()} onSwipeRight={saveOutfit} rotate>
        <div className="flex flex-col gap-2">
          {shownCats.map((cat) => {
            const item = current[cat] ? itemById.get(current[cat]!) : null;
            const isLocked = locked.has(cat);
            return (
              <div key={cat} className={"flex items-center gap-3 rounded-lg bg-raised p-2"}>
                {item ? <ItemPhoto item={item} sizes="96px" className="size-24 rounded-md" /> : <span className="size-24 rounded-md border-2 border-dashed border-line" />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-muted">{catLabel(cat)}</p>
                  <p className="truncate font-medium">{item?.name ?? "Nothing picked"}</p>
                </div>
                <button type="button" onClick={() => setLocked(toggled(locked, cat))} aria-pressed={isLocked} className={button(isLocked ? "primary" : "quiet", "sm")}>
                  {isLocked ? "Locked" : "Lock"}
                </button>
              </div>
            );
          })}
        </div>
      </Swipeable>

      <button type="button" onClick={() => shuffle()} className={button()}>
        Shuffle
      </button>
      <button type="button" onClick={saveOutfit} disabled={selectedIds.length === 0 || saving} className={button("soft")}>
        {saving ? "Saving…" : "Save as outfit"}
      </button>
      <Link href="/builder" className={button("quiet", "sm")}>
        Browse matches for one item
      </Link>
    </div>
  );
}
