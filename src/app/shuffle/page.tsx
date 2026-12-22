import { redirect } from "next/navigation";
import { CollectionNotice } from "@/app/_components/CollectionNotice";
import { Shuffler } from "@/app/_components/Shuffler";
import { Page } from "@/app/_components/ui/Page";
import { getActiveCollection } from "@/lib/collections";
import { FEATURES } from "@/lib/features";
import { getItems } from "@/lib/items";
import { getAllPairings } from "@/lib/pairings";

export default async function ShufflePage() {
  if (!FEATURES.shuffle) redirect("/");
  const collection = await getActiveCollection();
  const [items, pairings] = await Promise.all([getItems({ collectionId: collection?.id }), getAllPairings()]);
  return (
    <Page title="Shuffle" intro="Lock the pieces you like and reshuffle the rest." width="narrow">
      {collection && <CollectionNotice name={collection.name} />}
      <Shuffler items={items} pairings={pairings} />
    </Page>
  );
}
