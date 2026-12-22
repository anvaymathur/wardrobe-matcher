import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemScreen } from "@/app/_components/screens/ItemScreen";
import { getItem, getItemUsage } from "@/lib/items";
import { getMatchEditorData } from "@/lib/pairings";
import { getToday } from "@/lib/today";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getItem((await params).id))?.name ?? "Item" };
}

export default async function ItemPage({ params }: Props) {
  const item = await getItem((await params).id);
  if (!item) notFound();
  const [matches, usage, today] = await Promise.all([getMatchEditorData(item), getItemUsage(item.id), getToday()]);
  return <ItemScreen item={item} {...matches} {...usage} today={today} />;
}
