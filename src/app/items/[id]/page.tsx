import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AwayControls } from "@/app/_components/AwayControls";
import { DeleteButton } from "@/app/_components/DeleteButton";
import { FavoriteButton } from "@/app/_components/FavoriteButton";
import { ItemPhoto } from "@/app/_components/ItemPhoto";
import { MatchEditor } from "@/app/_components/MatchEditor";
import { ChatIcon, EditIcon, LinkIcon, OutfitIcon } from "@/app/_components/ui/icons";
import { Page, PageTitle, SectionTitle } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import { getItem, getItemUsage } from "@/lib/items";
import { storeName } from "@/lib/links";
import { getMatchEditorData } from "@/lib/pairings";
import { getToday } from "@/lib/today";
import { categoryLabel } from "@/lib/types";
import { dayName, monthDay } from "@/lib/weekDates";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getItem((await params).id))?.name ?? "Item" };
}

const day = (date: string) => `${dayName(date)}, ${monthDay(date)}`;

export default async function ItemPage({ params }: Props) {
  const item = await getItem((await params).id);
  if (!item) notFound();
  const [{ others, matched }, usage, today] = await Promise.all([getMatchEditorData(item), getItemUsage(item.id), getToday()]);

  // Newest first, so the next day it's planned for is the last one still ahead.
  const next = usage.dates.filter((d) => d >= today).at(-1);
  const last = usage.dates.find((d) => d < today);
  const facts = [
    ["Type", `${categoryLabel(item.category)}, ${item.subtype}`],
    ["Color", item.color],
    ["Next planned", next && (next === today ? "Today" : day(next))],
    ["Last planned", last && day(last)],
  ].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <Page back={{ href: "/", label: "Closet" }} width="medium">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,18rem)_1fr] sm:gap-8">
        <div className="relative">
          <ItemPhoto item={item} eager sizes="(min-width: 640px) 288px, 100vw" className="aspect-square rounded-3xl" />
          <span className="absolute right-3 top-3">
            <FavoriteButton id={item.id} name={item.name} favorite={item.favorite} />
          </span>
        </div>

        <div className="min-w-0">
          <PageTitle>{item.name}</PageTitle>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            {usage.outfits.length > 0 && (
              <>
                <dt className="text-muted">Outfits</dt>
                <dd className="flex flex-wrap gap-x-3">
                  {usage.outfits.slice(0, 4).map((o) => (
                    <Link key={o.id} href={`/outfits/${o.id}`} className="font-medium text-accent hover:underline">
                      {o.name}
                    </Link>
                  ))}
                  {usage.outfits.length > 4 && <span className="text-muted">and {usage.outfits.length - 4} more</span>}
                </dd>
              </>
            )}
          </dl>
          {item.notes && <p className="mt-3 max-w-prose whitespace-pre-line">{item.notes}</p>}

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/outfits/new?with=${item.id}`} className={button("primary", "sm")}>
              <OutfitIcon className="size-4.5" /> Build an outfit
            </Link>
            <Link href={`/assistant/new?tag=${item.id}`} className={button("soft", "sm")}>
              <ChatIcon className="size-4.5" /> Ask the stylist
            </Link>
          </div>
          <div className="mt-2">
            <AwayControls id={item.id} away={item.away} />
          </div>
          <div className="-ml-3 mt-1 flex flex-wrap">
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
