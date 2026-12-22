import type { Metadata } from "next";
import Link from "next/link";
import { OutfitCollage } from "@/app/_components/OutfitCollage";
import { PlusIcon } from "@/app/_components/ui/icons";
import { Empty, Page } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import { getOutfits } from "@/lib/outfits";

export const metadata: Metadata = { title: "Outfits" };

export default async function OutfitsPage() {
  const outfits = await getOutfits();
  const add = (
    <Link href="/outfits/new" className={button()}>
      <PlusIcon /> New outfit
    </Link>
  );
  return (
    <Page title="Outfits" width="wide" action={outfits.length > 0 && add}>
      {outfits.length === 0 ? (
        <Empty title="No outfits yet" action={add}>
          Save combinations you like, then drop them onto any day of the week.
        </Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4">
          {outfits.map((outfit) => (
            <li key={outfit.id} className="min-w-0">
              <Link href={`/outfits/${outfit.id}`} className="block">
                <OutfitCollage items={outfit.items} sizes="(min-width: 640px) 150px, 25vw" className="rounded-2xl" />
                <span className="mt-2 block truncate px-0.5 font-medium leading-snug">{outfit.name}</span>
                <span className="block truncate px-0.5 text-sm text-muted">
                  {outfit.items.length} {outfit.items.length === 1 ? "piece" : "pieces"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
