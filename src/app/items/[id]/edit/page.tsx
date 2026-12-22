import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemForm } from "@/app/_components/ItemForm";
import { Page } from "@/app/_components/ui/Page";
import { getItem } from "@/lib/items";

export const metadata: Metadata = { title: "Edit item" };

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  const item = await getItem((await params).id);
  if (!item) notFound();
  const { id, name, category, subtype, color, notes, sourceUrl, imagePath } = item;
  return (
    <Page title="Edit item" back={{ href: `/items/${id}`, label: name }} width="narrow">
      <ItemForm item={{ id, name, category, subtype, color, notes, sourceUrl, imagePath }} />
    </Page>
  );
}
