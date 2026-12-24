"use client";

import Link from "@/app/_components/ui/Link";
import { useNav } from "./offline/useLocal";
import { useState } from "react";
import { savePlan, setWeekBlock } from "@/lib/offline/saves";
import type { Outfit } from "@/lib/outfits";
import { toggleItem } from "@/lib/selection";
import type { ItemSummary } from "@/lib/types";
import { describeWeather } from "@/lib/weather";
import { weekStartKey } from "@/lib/weekDates";
import { ItemPhoto } from "./ItemPhoto";
import { ItemPicker } from "./ItemPicker";
import { OutfitCollage } from "./OutfitCollage";
import { OutfitIdeas } from "./OutfitIdeas";
import { DayForecast } from "./Weather";
import { SaveBar } from "./SaveBar";
import { Empty, SectionTitle } from "./ui/Page";
import { button, field } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";
import { useForecast } from "./useForecast";

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

/** Plan one day: start from a saved outfit or an idea, then adjust. */
export function DayPlanner({
  date,
  items,
  outfits,
  initial,
  matches,
  plannedOn,
  initialBlocked,
}: {
  date: string;
  items: ItemSummary[];
  outfits: Outfit[];
  initial: { itemIds: string[]; note: string } | null;
  matches: Record<string, string[]>;
  plannedOn: Record<string, string[]>;
  initialBlocked: string[];
}) {
  const [selected, setSelected] = useState(initial?.itemIds ?? []);
  const [note, setNote] = useState(initial?.note ?? "");
  const [blocked, setBlocked] = useState(initialBlocked);
  const { save, saving } = useSave();
  const { save: saveBlock } = useSave();
  const { forecast } = useForecast();
  const weather = forecast?.days[date];
  const toast = useToast();
  const router = useNav();

  if (items.length === 0) {
    return (
      <Empty title="Your closet is empty" action={<Link href="/items/new" className={button()}>Add an item</Link>}>
        Add some clothes first, then plan what to wear.
      </Empty>
    );
  }

  const picked = items.filter((i) => selected.includes(i.id));
  const empty = selected.length === 0 && !note.trim();

  const setBlock = (id: string, on: boolean) => {
    const apply = (value: boolean) => setBlocked((b) => (value ? [...b.filter((x) => x !== id), id] : b.filter((x) => x !== id)));
    apply(on);
    saveBlock(() => setWeekBlock(date, id, on), { onError: () => apply(!on) });
  };

  const submit = () =>
    save(() => savePlan(date, { itemIds: selected, note }), {
      onSuccess: () => {
        toast({ message: empty ? "Day cleared" : "Plan saved" });
        router.push(`/week?start=${weekStartKey(date)}`);
      },
    });

  return (
    <div className="flex flex-col gap-8">
      {weather && (
        <p className="-mt-3">
          <DayForecast day={weather} unit={forecast.unit} />
        </p>
      )}
      {outfits.length > 0 && (
        <section>
          <SectionTitle>Saved outfits</SectionTitle>
          <ul className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6">
            {outfits.map((o) => {
              const ids = o.items.map((i) => i.id);
              const on = sameSet(ids, selected);
              return (
                <li key={o.id} className="w-24 shrink-0">
                  <button type="button" aria-pressed={on} onClick={() => setSelected(ids)} className="block w-full text-left">
                    <OutfitCollage items={o.items} sizes="96px" className={`bg-raised p-1 outline-2 outline-offset-2 ${on ? "outline-ink" : "outline-transparent"}`} />
                    <span className="mt-2 line-clamp-2 text-[0.9375rem] font-medium leading-tight">{o.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <OutfitIdeas items={items} selected={selected} weather={weather && describeWeather(weather, forecast.unit)} onUse={(idea) => setSelected(idea.itemIds)} />

      <ItemPicker
        items={items}
        selected={selected}
        onToggle={(id) => setSelected((s) => toggleItem(s, id, items, true))}
        onePerType
        matches={matches}
        plannedOn={plannedOn}
        blocked={blocked}
      />

      {picked.length > 0 && (
        <section>
          <SectionTitle>Don&apos;t repeat this week</SectionTitle>
          <p className="-mt-2 mb-3 text-muted">Turn this on for pieces you only want to wear once. They fade on the other days.</p>
          <ul className="flex flex-col gap-1">
            {picked.map((item) => (
              <li key={item.id}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3">
                  <ItemPhoto item={item} tiny sizes="96px" className="aspect-[4/5] h-12 shrink-0 rounded" />
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                  <input type="checkbox" checked={blocked.includes(item.id)} onChange={(e) => setBlock(item.id, e.target.checked)} className="size-6" />
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}

      <label className="block">
        <span className="mb-1.5 block font-semibold">Note</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={280} placeholder="Dinner with friends" className={`${field} resize-y`} />
      </label>

      <SaveBar
        items={picked}
        empty={initial && empty ? "Saving now clears this day" : "Tap items to build the day"}
        label={initial && empty ? "Clear day" : "Save plan"}
        saving={saving}
        disabled={empty && !initial}
        onSave={submit}
      />
    </div>
  );
}
