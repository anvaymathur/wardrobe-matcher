import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/app/_components/DeleteButton";
import { ItemPhoto } from "@/app/_components/ItemPhoto";
import { PlanOutfitButton } from "@/app/_components/PlanOutfitButton";
import { ShareOutfit } from "@/app/_components/ShareOutfit";
import { EditIcon } from "@/app/_components/ui/icons";
import { Page, PageTitle } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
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
  const planned = Object.fromEntries(
    Object.entries(plans).flatMap(([date, p]) => (p.items.length ? [[date, p.items.map((i) => i.name).join(", ")]] : [])),
  );

  return (
    <Page back={{ href: "/outfits", label: "Outfits" }}>
      <PageTitle>{outfit.name}</PageTitle>
      {outfit.notes && <p className="mt-2 max-w-prose whitespace-pre-line text-muted">{outfit.notes}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-2">
        <PlanOutfitButton outfitId={outfit.id} today={today} planned={planned} />
        <Link href={`/outfits/${outfit.id}/edit`} className={button("quiet", "sm")}>
          <EditIcon className="size-4.5" /> Edit
        </Link>
        <ShareOutfit id={outfit.id} name={outfit.name} />
        <DeleteButton kind="outfit" id={outfit.id} name={outfit.name} then="/outfits" />
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
        {outfit.items.map((item, i) => (
          <li key={item.id} className="min-w-0">
            <Link href={`/items/${item.id}`} className="block">
              <ItemPhoto item={item} eager={i < 2} sizes="(min-width: 768px) 360px, 50vw" className="aspect-square rounded-2xl" />
              <span className="mt-2 block truncate px-0.5 font-medium leading-snug">{item.name}</span>
              <span className="block truncate px-0.5 text-sm text-muted">{item.subtype}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
