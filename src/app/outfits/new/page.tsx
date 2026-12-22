import type { Metadata } from "next";
import { CollectionNotice } from "@/app/_components/CollectionNotice";
import { OutfitForm } from "@/app/_components/OutfitForm";
import { Page } from "@/app/_components/ui/Page";
import { getActiveCollection } from "@/lib/collections";
import { getItems } from "@/lib/items";
import { getMatchMap } from "@/lib/pairings";

export const metadata: Metadata = { title: "New outfit" };

export default async function NewOutfitPage({ searchParams }: { searchParams: Promise<{ with?: string }> }) {
  const [{ with: startId }, collection] = await Promise.all([searchParams, getActiveCollection()]);
  const [items, matches] = await Promise.all([getItems({ collectionId: collection?.id }), getMatchMap()]);
  return (
    <Page title="New outfit" back={{ href: "/outfits", label: "Outfits" }}>
      {collection && <CollectionNotice name={collection.name} />}
      <OutfitForm items={items} matches={matches} startWith={items.some((i) => i.id === startId) ? [startId!] : []} />
    </Page>
  );
}
