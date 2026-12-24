import Link from "@/app/_components/ui/Link";
import { OutfitCollage } from "@/app/_components/OutfitCollage";
import { PlusIcon } from "@/app/_components/ui/icons";
import { Empty, Page } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import type { Outfit } from "@/lib/outfits";

export function OutfitsScreen({ outfits }: { outfits: Outfit[] }) {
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
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
          {outfits.map((outfit, i) => (
            <li key={outfit.id} className="min-w-0">
              <Link href={`/outfits/${outfit.id}`} className="block rounded-md">
                <OutfitCollage items={outfit.items} eager={i < 2} sizes="(min-width: 1024px) 110px, 25vw" className="bg-raised p-1.5" />
                <span className="mt-2 line-clamp-2 text-lg font-semibold leading-tight">{outfit.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
