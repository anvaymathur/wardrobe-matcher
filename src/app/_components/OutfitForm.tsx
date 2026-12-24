"use client";

import Link from "@/app/_components/ui/Link";
import { useNav } from "./offline/useLocal";
import { useState } from "react";
import { setCookie } from "@/lib/cookies";
import { createCollection, createOutfit, updateCollection, updateOutfit } from "@/lib/offline/saves";
import { toggleItem } from "@/lib/selection";
import type { ItemSummary } from "@/lib/types";
import { ItemPicker } from "./ItemPicker";
import { OutfitIdeas } from "./OutfitIdeas";
import { SaveBar } from "./SaveBar";
import { Empty } from "./ui/Page";
import { button, field } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";

const inOrder = (items: ItemSummary[], ids: string[]) => ids.flatMap((id) => items.find((i) => i.id === id) ?? []);

function NoItems() {
  return (
    <Empty title="Your closet is empty" action={<Link href="/items/new" className={button()}>Add an item</Link>}>
      Add some clothes first, then come back.
    </Empty>
  );
}

/** Create an outfit, or edit `outfit`. */
export function OutfitForm({
  items,
  matches,
  outfit,
  startWith = [],
}: {
  items: ItemSummary[];
  matches: Record<string, string[]>;
  outfit?: { id: string; name: string; notes: string | null; itemIds: string[] };
  startWith?: string[];
}) {
  const [name, setName] = useState(outfit?.name ?? "");
  const [notes, setNotes] = useState(outfit?.notes ?? "");
  const [selected, setSelected] = useState(outfit?.itemIds ?? startWith);
  const { save, saving } = useSave();
  const toast = useToast();
  const router = useNav();

  if (items.length === 0) return <NoItems />;
  const picked = inOrder(items, selected);

  const submit = () => {
    // A name shouldn't stand in the way: fall back to the pieces themselves.
    const input = { name: name.trim() || picked.slice(0, 2).map((i) => i.name).join(" + ").slice(0, 80), notes, itemIds: selected };
    save(() => (outfit ? updateOutfit(outfit.id, input) : createOutfit(input)), {
      onSuccess: ({ id }) => {
        toast({ message: outfit ? "Changes saved" : "Outfit saved" });
        router.push(`/outfits/${id}`);
      },
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <OutfitIdeas
        items={items}
        selected={selected}
        onUse={(idea) => {
          setSelected(idea.itemIds);
          setName((n) => n || idea.name);
        }}
      />
      <ItemPicker items={items} selected={selected} onToggle={(id) => setSelected((s) => toggleItem(s, id, items, true))} onePerType matches={matches} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block font-semibold">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Weekend casual" className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-semibold">Notes</span>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="Roll the sleeves" className={field} />
        </label>
      </div>
      <SaveBar items={picked} empty="Tap items to build the outfit" label={outfit ? "Save" : "Save outfit"} saving={saving} disabled={picked.length === 0} onSave={submit} />
    </div>
  );
}

/** Create a collection, or edit `collection`. */
export function CollectionForm({ items, collection }: { items: ItemSummary[]; collection?: { id: string; name: string; itemIds: string[] } }) {
  const [name, setName] = useState(collection?.name ?? "");
  const [selected, setSelected] = useState(collection?.itemIds ?? []);
  const { save, saving } = useSave();
  const toast = useToast();
  const router = useNav();

  if (items.length === 0) return <NoItems />;

  const submit = () => {
    if (!name.trim()) return toast({ message: "Give the collection a name first.", error: true });
    const input = { name, itemIds: selected };
    save(() => (collection ? updateCollection(collection.id, input) : createCollection(input)), {
      onSuccess: ({ id }) => {
        if (!collection) setCookie("collection", id); // switch the closet to it
        toast({ message: collection ? "Changes saved" : `Now showing ${name.trim()}` });
        router.push("/");
      },
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <label className="block">
        <span className="mb-1.5 block font-semibold">Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Japan trip" className={field} />
      </label>
      <ItemPicker items={items} selected={selected} onToggle={(id) => setSelected((s) => toggleItem(s, id, items, false))} />
      <SaveBar items={inOrder(items, selected)} empty="Tap the items to include" label={collection ? "Save" : "Create"} saving={saving} disabled={selected.length === 0} onSave={submit} />
    </div>
  );
}
