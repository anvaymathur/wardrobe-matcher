import type { Metadata } from "next";
import { OutfitsScreen } from "@/app/_components/screens/OutfitsScreen";
import { getOutfits } from "@/lib/outfits";

export const metadata: Metadata = { title: "Outfits" };

export default async function OutfitsPage() {
  return <OutfitsScreen outfits={await getOutfits()} />;
}
