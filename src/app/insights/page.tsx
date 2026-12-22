import type { Metadata } from "next";
import Link from "next/link";
import { ItemPhoto } from "@/app/_components/ItemPhoto";
import { Empty, Page, SectionTitle } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import { closetInsights, type WornItem } from "@/lib/insights";
import { getClosetItems } from "@/lib/items";
import { getWears } from "@/lib/planner";
import { getToday } from "@/lib/today";
import { groupByCategory } from "@/lib/types";
import { monthDay } from "@/lib/weekDates";

export const metadata: Metadata = { title: "What you wear" };

function WornGrid({ worn, caption }: { worn: WornItem[]; caption: (w: WornItem) => string }) {
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6 sm:gap-x-3">
      {worn.map((w) => (
        <li key={w.item.id} className="min-w-0">
          <Link href={`/items/${w.item.id}`} className="block">
            <ItemPhoto item={w.item} sizes="(min-width: 640px) 120px, 33vw" className="aspect-square rounded-2xl" />
            <span className="mt-1.5 block truncate text-sm font-medium">{w.item.name}</span>
            <span className="block truncate text-sm text-muted">{caption(w)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function InsightsPage() {
  const [items, wears, today] = await Promise.all([getClosetItems(), getWears(), getToday()]);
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
        <div className="flex flex-col gap-9">
          <p className="max-w-prose text-lg">
            You&apos;ve worn <strong className="font-semibold">{wornShare}%</strong> of your closet over {daysPlanned} planned {daysPlanned === 1 ? "day" : "days"}.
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
        <section className="mt-9">
          <SectionTitle aside={`${items.length} items`}>In your closet</SectionTitle>
          <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2">
            {groups.map((g) => (
              <div key={g.category} className="contents">
                <dt>{g.label}</dt>
                <dd aria-hidden className="h-2 rounded-full bg-accent" style={{ width: `${(g.items.length / biggest) * 100}%` }} />
                <dd className="tabular-nums text-muted">{g.items.length}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </Page>
  );
}
