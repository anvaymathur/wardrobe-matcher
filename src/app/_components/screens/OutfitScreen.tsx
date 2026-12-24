import Link from "@/app/_components/ui/Link";
import { DeleteButton } from "@/app/_components/DeleteButton";
import { OutfitCollage } from "@/app/_components/OutfitCollage";
import { PlanOutfitButton } from "@/app/_components/PlanOutfitButton";
import { ShareOutfit } from "@/app/_components/ShareOutfit";
import { ChevronRightIcon, EditIcon } from "@/app/_components/ui/icons";
import { Page, PageTitle } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import type { Outfit } from "@/lib/outfits";
import type { DayPlan } from "@/lib/planner";

export function OutfitScreen({ outfit, plans, today }: { outfit: Outfit; /** What's planned from today on. */ plans: Record<string, DayPlan>; today: string }) {
  const planned = Object.fromEntries(
    Object.entries(plans).flatMap(([date, p]) => (p.items.length ? [[date, p.items.map((i) => i.name).join(", ")]] : [])),
  );

  return (
    <Page back={{ href: "/outfits", label: "Outfits" }}>
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1.1fr)_1fr] sm:gap-10">
        <OutfitCollage items={outfit.items} eager linked sizes="(min-width: 640px) 230px, 60vw" className="rounded-lg bg-raised p-2" />
        <div className="min-w-0">
          <PageTitle>{outfit.name}</PageTitle>
          {outfit.notes && <p className="mt-2 max-w-prose whitespace-pre-line text-muted">{outfit.notes}</p>}
          <div className="mt-5">
            <PlanOutfitButton outfitId={outfit.id} today={today} planned={planned} />
          </div>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {outfit.items.map((item) => (
              <li key={item.id}>
                <Link href={`/items/${item.id}`} className="flex min-h-13 items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block font-semibold leading-tight">{item.name}</span>
                    <span className="block text-[0.9375rem] leading-tight text-muted">{item.subtype}</span>
                  </span>
                  <ChevronRightIcon className="size-4.5 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="-ml-4 mt-3 flex flex-wrap">
            <Link href={`/outfits/${outfit.id}/edit`} className={button("quiet", "sm")}>
              <EditIcon className="size-4.5" /> Edit
            </Link>
            <ShareOutfit id={outfit.id} name={outfit.name} />
            <DeleteButton kind="outfit" id={outfit.id} name={outfit.name} then="/outfits" />
          </div>
        </div>
      </div>
    </Page>
  );
}
