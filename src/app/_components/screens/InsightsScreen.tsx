import Link from "@/app/_components/ui/Link";
import { ItemPhoto } from "@/app/_components/ItemPhoto";
import { Empty, Page, SectionTitle } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import { closetInsights, type Wear, type WornItem } from "@/lib/insights";
import type { ClosetItem } from "@/lib/items";
import { groupByCategory } from "@/lib/types";
import { monthDay } from "@/lib/weekDates";

function WornGrid({ worn, caption }: { worn: WornItem[]; caption: (w: WornItem) => string }) {
  return (
    <ul className="grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-6 sm:gap-x-3">
      {worn.map((w) => (
        <li key={w.item.id} className="min-w-0">
          <Link href={`/items/${w.item.id}`} className="block">
            <ItemPhoto item={w.item} sizes="(min-width: 640px) 120px, 33vw" className="aspect-[4/5] rounded-md" />
            <span className="mt-1.5 line-clamp-2 text-[0.9375rem] font-semibold leading-tight">{w.item.name}</span>
            <span className="block text-[0.9375rem] text-muted">{caption(w)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function InsightsScreen({ items, wears, today }: { items: ClosetItem[]; wears: Wear[]; today: string }) {
  const { daysPlanned, mostWorn, leftOut, wornShare } = closetInsights(items, wears, today);
  const groups = groupByCategory(items);
  const biggest = Math.max(1, ...groups.map((g) => g.items.length));

  return (
    <Page title="What you wear" intro="Based on the days you've planned." back={{ href: "/", label: "Closet" }}>
      {daysPlanned === 0 ? (
        <Empty title="Nothing to show yet" action={<Link href="/week" className={button()}>Plan a day</Link>}>
          Plan what you wear for a week or two, and this will show your favorites and what you forget about.
        </Empty>
      ) : (
        <div className="flex flex-col gap-10">
          <p className="max-w-prose text-xl leading-snug">
            You&apos;ve worn <strong className="font-bold">{wornShare}%</strong> of your closet over {daysPlanned} planned {daysPlanned === 1 ? "day" : "days"}.
          </p>
          <section>
            <SectionTitle>Worn the most</SectionTitle>
            <WornGrid worn={mostWorn} caption={(w) => (w.times === 1 ? "Once" : `${w.times} times`)} />
          </section>
          {leftOut.length > 0 && (
            <section>
              <SectionTitle aside="Not in 6 weeks">Left out</SectionTitle>
              <WornGrid worn={leftOut} caption={(w) => (w.last ? `Last ${monthDay(w.last)}` : "Never planned")} />
            </section>
          )}
        </div>
      )}
      {items.length > 0 && (
        <section className="mt-10">
          <SectionTitle aside={`${items.length} items`}>In your closet</SectionTitle>
          <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2">
            {groups.map((g) => (
              <div key={g.category} className="contents">
                <dt>{g.label}</dt>
                <dd aria-hidden className="h-3 rounded-sm bg-ink" style={{ width: `${(g.items.length / biggest) * 100}%` }} />
                <dd className="tabular-nums text-muted">{g.items.length}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </Page>
  );
}
