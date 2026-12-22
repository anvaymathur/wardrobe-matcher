import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PackingList } from "@/app/_components/PackingList";
import { Empty, Page } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import { getCollection } from "@/lib/collections";
import { getItems } from "@/lib/items";

export const metadata: Metadata = { title: "Packing list" };

export default async function PackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [collection, items] = await Promise.all([getCollection(id), getItems({ collectionId: id })]);
  if (!collection) notFound();
  return (
    <Page title={collection.name} intro="Tick things off as you pack." back={{ href: "/", label: "Closet" }} width="narrow">
      {items.length === 0 ? (
        <Empty title="Nothing to pack yet" action={<Link href={`/collections/${id}/edit`} className={button()}>Add items</Link>} />
      ) : (
        <PackingList id={id} items={items} />
      )}
    </Page>
  );
}
