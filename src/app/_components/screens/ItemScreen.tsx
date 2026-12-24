import Link from "@/app/_components/ui/Link";
import { AwayControls } from "@/app/_components/AwayControls";
import { DeleteButton } from "@/app/_components/DeleteButton";
import { FavoriteButton } from "@/app/_components/FavoriteButton";
import { ItemPhoto } from "@/app/_components/ItemPhoto";
import { MatchEditor } from "@/app/_components/MatchEditor";
import { ChatIcon, EditIcon, LinkIcon, OutfitIcon } from "@/app/_components/ui/icons";
import { DayTag } from "@/app/_components/ui/DayTag";
import { Page, PageTitle, SectionTitle } from "@/app/_components/ui/Page";
import { button, textLink } from "@/app/_components/ui/styles";
import type { ReactNode } from "react";
import { storeName } from "@/lib/links";
import { categoryLabel, type ItemSummary } from "@/lib/types";
import { dayName, monthDay } from "@/lib/weekDates";

const day = (date: string) => `${dayName(date)}, ${monthDay(date)}`;

export function ItemScreen({
  item,
  others,
  matched,
  outfits,
  dates,
  today,
}: {
  item: ItemSummary & { away: string | null; color: string | null; notes: string | null; sourceUrl: string | null; favorite: boolean };
  others: ItemSummary[];
  matched: Record<string, number>;
  outfits: { id: string; name: string }[];
  /** Days it's planned on, latest first. */
  dates: string[];
  today: string;
}) {
  // Newest first, so the next day it's planned for is the last one still ahead.
  const next = dates.filter((d) => d >= today).at(-1);
  const last = dates.find((d) => d < today);
  const facts = ([
    ["Type", `${categoryLabel(item.category)}, ${item.subtype}`],
    ["Color", item.color],
    ["Next planned", next && <DayTag key="next" date={next}>{next === today ? "Today" : day(next)}</DayTag>],
    ["Last planned", last && <DayTag key="last" date={last}>{day(last)}</DayTag>],
  ] satisfies [string, ReactNode][]).filter(([, value]) => value);

  return (
    <Page back={{ href: "/", label: "Closet" }} width="medium">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,20rem)_1fr] sm:gap-10">
        <div className="relative">
          <ItemPhoto item={item} eager sizes="(min-width: 640px) 320px, 100vw" className="aspect-square rounded-lg sm:aspect-[4/5]" />
          <span className="absolute right-1.5 top-1.5">
            <FavoriteButton id={item.id} name={item.name} favorite={item.favorite} />
          </span>
        </div>

        <div className="min-w-0">
          <PageTitle>{item.name}</PageTitle>
          <dl className="mt-4 grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-2">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            {outfits.length > 0 && (
              <>
                <dt className="text-muted">Outfits</dt>
                <dd className="flex flex-wrap gap-x-4 gap-y-1">
                  {outfits.slice(0, 4).map((o) => (
                    <Link key={o.id} href={`/outfits/${o.id}`} className={textLink}>
                      {o.name}
                    </Link>
                  ))}
                  {outfits.length > 4 && <span className="text-muted">and {outfits.length - 4} more</span>}
                </dd>
              </>
            )}
          </dl>
          {item.notes && <p className="mt-4 max-w-prose whitespace-pre-line">{item.notes}</p>}

          <div className="mt-6 flex flex-wrap gap-2">
            <Link href={`/outfits/new?with=${item.id}`} className={button()}>
              <OutfitIcon className="size-4.5" /> Build an outfit
            </Link>
            <Link href={`/assistant/new?tag=${item.id}`} className={button("soft")}>
              <ChatIcon className="size-4.5" /> Ask the stylist
            </Link>
          </div>
          <div className="mt-2">
            <AwayControls id={item.id} away={item.away} />
          </div>
          <div className="-ml-4 mt-1 flex flex-wrap">
            <Link href={`/items/${item.id}/edit`} className={button("quiet", "sm")}>
              <EditIcon className="size-4.5" /> Edit
            </Link>
            {item.sourceUrl && (
              <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className={button("quiet", "sm")}>
                <LinkIcon className="size-4.5" /> {storeName(item.sourceUrl)}
              </a>
            )}
            <DeleteButton kind="item" id={item.id} name={item.name} then="/" />
          </div>
        </div>
      </div>

      <section className="mt-10">
        <SectionTitle aside="Tap to match">Goes with</SectionTitle>
        <MatchEditor key={item.id} itemId={item.id} others={others} initialMatched={matched} />
      </section>
    </Page>
  );
}
