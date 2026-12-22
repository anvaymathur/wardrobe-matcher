import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/app/_components/DeleteButton";
import { CollectionForm } from "@/app/_components/OutfitForm";
import { Page } from "@/app/_components/ui/Page";
import { getCollection } from "@/lib/collections";
import { getItems } from "@/lib/items";

export const metadata: Metadata = { title: "Edit collection" };

export default async function EditCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [collection, items] = await Promise.all([getCollection(id), getItems()]);
  if (!collection) notFound();
  return (
    <Page title="Edit collection" back={{ href: "/", label: "Closet" }} action={<DeleteButton kind="collection" id={id} name={collection.name} then="/" />}>
      <CollectionForm items={items} collection={collection} />
    </Page>
  );
}
