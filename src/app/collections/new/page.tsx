import type { Metadata } from "next";
import { CollectionForm } from "@/app/_components/OutfitForm";
import { Page } from "@/app/_components/ui/Page";
import { getItems } from "@/lib/items";

export const metadata: Metadata = { title: "New collection" };

export default async function NewCollectionPage() {
  return (
    <Page title="New collection" intro="Pick the items to include, like what you're packing for a trip." back={{ href: "/", label: "Closet" }}>
      <CollectionForm items={await getItems()} />
    </Page>
  );
}
