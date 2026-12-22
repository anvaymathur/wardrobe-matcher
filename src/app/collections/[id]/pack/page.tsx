import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PackScreen } from "@/app/_components/screens/PackScreen";
import { getCollection } from "@/lib/collections";
import { getItems } from "@/lib/items";

export const metadata: Metadata = { title: "Packing list" };

export default async function PackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [collection, items] = await Promise.all([getCollection(id), getItems({ collectionId: id })]);
  if (!collection) notFound();
  return <PackScreen id={id} name={collection.name} items={items} />;
}
