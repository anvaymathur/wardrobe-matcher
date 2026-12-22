import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OutfitForm } from "@/app/_components/OutfitForm";
import { Page } from "@/app/_components/ui/Page";
import { getItems } from "@/lib/items";
import { getOutfit } from "@/lib/outfits";
import { getMatchMap } from "@/lib/pairings";

export const metadata: Metadata = { title: "Edit outfit" };

export default async function EditOutfitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [outfit, items, matches] = await Promise.all([getOutfit(id), getItems(), getMatchMap()]);
  if (!outfit) notFound();
  return (
    <Page title="Edit outfit" back={{ href: `/outfits/${id}`, label: outfit.name }}>
      <OutfitForm items={items} matches={matches} outfit={{ ...outfit, itemIds: outfit.items.map((i) => i.id) }} />
    </Page>
  );
}
