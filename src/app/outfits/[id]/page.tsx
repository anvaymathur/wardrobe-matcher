import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OutfitScreen } from "@/app/_components/screens/OutfitScreen";
import { getOutfit } from "@/lib/outfits";
import { getPlansForRange } from "@/lib/planner";
import { getToday } from "@/lib/today";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getOutfit((await params).id))?.name ?? "Outfit" };
}

export default async function OutfitPage({ params }: Props) {
  const [{ id }, today] = await Promise.all([params, getToday()]);
  const [outfit, plans] = await Promise.all([getOutfit(id), getPlansForRange(today, 2)]);
  if (!outfit) notFound();
  return <OutfitScreen outfit={outfit} plans={plans} today={today} />;
}
