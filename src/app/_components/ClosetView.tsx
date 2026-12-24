"use client";

import Link from "@/app/_components/ui/Link";
import { useSearchParams } from "next/navigation";
import { useNav } from "./offline/useLocal";
import { useDeferredValue, useMemo, useState } from "react";
import { deleteItem, setAway, setFavorite } from "@/lib/offline/saves";
import { filterCloset, NO_FILTER, readFilter, SORTS, writeFilter, type ClosetFilter, type Sort } from "@/lib/closetFilter";
import { setCookie } from "@/lib/cookies";
import type { ClosetItem } from "@/lib/items";
import type { SwipeAction, SwipeSettings } from "@/lib/swipe";
import { AWAY, CATEGORIES, categoryPlural, type Away } from "@/lib/types";
import type { DayPlan } from "@/lib/planner";
import { addDays } from "@/lib/weekDates";
import { DayTicket } from "./DayTicket";
import { FavoriteButton } from "./FavoriteButton";
import { ItemPhoto } from "./ItemPhoto";
import { Swipeable } from "./Swipeable";
import { ChartIcon, CheckIcon, ChevronDownIcon, EditIcon, GearIcon, PlusIcon, SearchIcon, StarIcon, TrashIcon, WashIcon } from "./ui/icons";
import { Empty, Page, pageTitle } from "./ui/Page";
import { ConfirmSheet, Sheet } from "./ui/Sheet";
import { button, chip, iconButton, textLink } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";
import { useForecast } from "./useForecast";
import { useToday } from "./useToday";

type Collection = { id: string; name: string; itemCount: number };

/** What to wear today and tomorrow, then the closet. Every item is already in the browser, so searching, filtering
 * and switching collections are instant. */
export function ClosetView({
  items,
  collections,
  initialCollectionId,
  swipe,
  serverToday,
  plans,
}: {
  items: ClosetItem[];
  collections: Collection[];
  initialCollectionId: string | null;
  swipe: SwipeSettings;
  serverToday: string;
  /** From today on. */
  plans: Record<string, DayPlan>;
}) {
  const today = useToday(serverToday);
  const { forecast } = useForecast();
  const params = useSearchParams();
  const [filter, setFilter] = useState<ClosetFilter>(() => readFilter(params));
  const [collectionId, setCollectionId] = useState(initialCollectionId);
  const [choosing, setChoosing] = useState(false);
  const [deleting, setDeleting] = useState<ClosetItem | null>(null);
  const router = useNav();
  const toast = useToast();
  const { save, saving } = useSave();

  const collection = collections.find((c) => c.id === collectionId);
  const inCollection = useMemo(
    () => (collection ? items.filter((i) => i.collectionIds.includes(collection.id)) : items),
    [items, collection],
  );
  const deferred = useDeferredValue(filter);
  const shown = useMemo(() => filterCloset(inCollection, deferred), [inCollection, deferred]);
  const unmatched = inCollection.filter((i) => i.matchCount === 0 && i.away !== "STORAGE").length;
  const awayCount = (away: Away) => inCollection.filter((i) => i.away === away).length;
  const filtering = writeFilter({ ...filter, sort: "newest" }) !== "";

  const update = (change: Partial<ClosetFilter>) => {
    const next = { ...filter, ...change };
    setFilter(next);
    window.history.replaceState(null, "", `/${writeFilter(next)}`);
  };
  const chooseCollection = (id: string | null) => {
    setCollectionId(id);
    setCookie("collection", id ?? "all"); // other pages read this too
    setChoosing(false);
  };

  const runSwipe = (action: SwipeAction, item: ClosetItem) => {
    if (action === "favorite") save(() => setFavorite(item.id, !item.favorite));
    if (action === "wash") {
      const clean = item.away !== null;
      save(() => setAway([item.id], clean ? null : "WASH"), {
        onSuccess: () => toast({ message: clean ? `${item.name} is back` : `${item.name} is in the wash` }),
      });
    }
    if (action === "edit") router.push(`/items/${item.id}/edit`);
    if (action === "delete") setDeleting(item);
  };

  const settings = (
    <Link href="/settings" aria-label="Settings" className={`${iconButton} sm:hidden`}>
      <GearIcon className="size-5.5" />
    </Link>
  );

  if (items.length === 0) {
    return (
      <Page title="Closet" width="wide" action={settings}>
        <Empty
          title="Your closet is empty"
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/items/import" className={button()}>
                Add several photos
              </Link>
              <Link href="/items/new" className={button("line")}>
                Add one item
              </Link>
            </div>
          }
        >
          Start with a few tops and bottoms you wear a lot, then match them up.
        </Empty>
      </Page>
    );
  }

  return (
    <Page width="wide">
      <ul aria-label="What to wear" className="no-scrollbar -mx-4 mb-6 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {[today, addDays(today, 1)].map((date, i) => (
          <li key={date} className="w-[88%] max-w-md shrink-0 snap-start sm:w-auto sm:max-w-none sm:flex-1 sm:shrink">
            <DayTicket date={date} title={i ? "Tomorrow" : "Today"} plan={plans[date]} forecast={forecast} />
          </li>
        ))}
      </ul>

      <header className="mb-3 flex min-h-11 items-center justify-between gap-2">
        <h1 className="min-w-0">
          <button type="button" onClick={() => setChoosing(true)} aria-haspopup="dialog" className={`flex max-w-full items-center gap-1 ${pageTitle}`}>
            <span className="truncate pb-0.5">{collection?.name ?? "Closet"}</span>
            <ChevronDownIcon className="mt-1 size-6" />
          </button>
        </h1>
        <div className="-mr-2 flex items-center">
          <Link href="/insights" aria-label="What you wear" className={iconButton}>
            <ChartIcon className="size-5.5" />
          </Link>
          {settings}
        </div>
      </header>

      <search className="block">
        <div className="flex gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-surface pl-3 focus-within:border-ink">
            <SearchIcon className="size-5 text-muted" />
            <input
              type="search"
              value={filter.q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="Name, type or color"
              aria-label="Search your closet"
              className="min-h-11 min-w-0 flex-1 bg-transparent pr-3 outline-none placeholder:text-muted/75"
            />
          </label>
          <select value={filter.sort} aria-label="Sort by" onChange={(e) => update({ sort: e.target.value as Sort })} className="min-h-11 max-w-34 rounded-lg border border-line bg-surface px-2.5 font-medium outline-none focus:border-ink">
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="no-scrollbar -mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {CATEGORIES.map((c) => {
            const active = filter.category === c;
            return (
              <button key={c} type="button" aria-pressed={active} onClick={() => update({ category: active ? null : c })} className={chip(active)}>
                {categoryPlural(c)}
              </button>
            );
          })}
          <button type="button" aria-pressed={filter.favorite} onClick={() => update({ favorite: !filter.favorite })} className={chip(filter.favorite)}>
            <StarIcon className="size-4" filled={filter.favorite} /> Favorites
          </button>
          {(unmatched > 0 || filter.unmatched) && (
            <button type="button" aria-pressed={filter.unmatched} onClick={() => update({ unmatched: !filter.unmatched })} className={chip(filter.unmatched)}>
              No matches yet <span className="tabular-nums">{unmatched}</span>
            </button>
          )}
          {(Object.keys(AWAY) as Away[]).map((away) => {
            const active = filter.away === away;
            return (
              (awayCount(away) > 0 || active) && (
                <button key={away} type="button" aria-pressed={active} onClick={() => update({ away: active ? null : away })} className={chip(active)}>
                  {AWAY[away]} <span className="tabular-nums">{awayCount(away)}</span>
                </button>
              )
            );
          })}
        </div>
      </search>

      <p aria-live="polite" className={filtering ? "mt-3 flex min-h-10 items-center gap-3" : "sr-only"}>
        {shown.length} {shown.length === 1 ? "item" : "items"}
        {filtering && (
          <button type="button" onClick={() => update({ ...NO_FILTER, sort: filter.sort })} className={`min-h-10 ${textLink}`}>
            Clear filters
          </button>
        )}
      </p>

      {collection && (
        <Link href={`/collections/${collection.id}/pack`} className={`${button("soft", "sm")} mt-3`}>
          <CheckIcon className="size-4.5" /> Packing list
        </Link>
      )}

      {filter.away === "WASH" && shown.length > 0 && (
        <button
          type="button"
          disabled={saving}
          onClick={() =>
            save(() => setAway(shown.map((i) => i.id), null), {
              onSuccess: () => {
                toast({ message: "All clean" });
                update({ away: null });
              },
            })
          }
          className={`${button()} mt-1`}
        >
          <WashIcon /> Washing&apos;s done
        </button>
      )}

      {shown.length === 0 ? (
        <div className="mt-4">
        <Empty title={filtering ? "Nothing matches" : "This collection is empty"}>
          {filtering ? "Try fewer filters or a different word." : "Edit the collection to put some items in it."}
        </Empty>
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-6">
          {shown.map((item, i) => (
            <li key={item.id} className="min-w-0">
              <Swipeable
                onSwipeLeft={swipe.left === "none" ? undefined : () => runSwipe(swipe.left, item)}
                onSwipeRight={swipe.right === "none" ? undefined : () => runSwipe(swipe.right, item)}
                behind={<SwipeHints swipe={swipe} />}
              >
                <Link href={`/items/${item.id}`} className="block bg-bg">
                  <ItemPhoto item={item} eager={i < 6} sizes="(min-width: 1024px) 180px, (min-width: 640px) 25vw, 33vw" className="aspect-[4/5] rounded-md" />
                  <span className="mt-1.5 line-clamp-2 text-[0.9375rem] font-medium leading-tight">{item.name}</span>
                </Link>
                <span className="absolute right-0 top-0">
                  <FavoriteButton id={item.id} name={item.name} favorite={item.favorite} />
                </span>
              </Swipeable>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={choosing} onClose={() => setChoosing(false)} title="Show">
        <ul className="-mx-2 flex flex-col">
          <CollectionRow name="Everything" count={items.length} active={!collection} onChoose={() => chooseCollection(null)} />
          {collections.map((c) => (
            <CollectionRow key={c.id} name={c.name} count={c.itemCount} active={c.id === collection?.id} onChoose={() => chooseCollection(c.id)} editHref={`/collections/${c.id}/edit`} />
          ))}
        </ul>
        <Link href="/collections/new" className={`${button("soft")} mt-3 w-full`}>
          <PlusIcon /> New collection
        </Link>
        <p className="mt-3 text-[0.9375rem] text-muted">A collection is a smaller closet, like what you&apos;re packing for a trip.</p>
      </Sheet>

      <ConfirmSheet
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.name ?? "item"}?`}
        confirmLabel="Delete item"
        pending={saving}
        onConfirm={() =>
          deleting &&
          save(() => deleteItem(deleting.id), {
            onSuccess: () => {
              toast({ message: `Deleted ${deleting.name}` });
              setDeleting(null);
              router.refresh();
            },
          })
        }
      >
        It also comes off any outfits and planned days. This can&apos;t be undone.
      </ConfirmSheet>
    </Page>
  );
}

const HINT = {
  wash: { Icon: WashIcon, tone: "text-ink" },
  favorite: { Icon: StarIcon, tone: "text-ink" },
  edit: { Icon: EditIcon, tone: "text-ink" },
  delete: { Icon: TrashIcon, tone: "text-danger" },
} as const;

function SwipeHints({ swipe }: { swipe: SwipeSettings }) {
  // Swiping right uncovers the left edge, and the other way round.
  return ([["right", "left-2"], ["left", "right-2"]] as const).map(([side, position]) => {
    const action = swipe[side];
    if (action === "none") return null;
    const { Icon, tone } = HINT[action];
    return (
      <span key={side} aria-hidden className={`absolute top-[35%] ${position} ${tone}`}>
        <Icon className="size-7" />
      </span>
    );
  });
}

function CollectionRow({ name, count, active, onChoose, editHref }: { name: string; count: number; active: boolean; onChoose: () => void; editHref?: string }) {
  return (
    <li className="flex items-center">
      <button type="button" onClick={onChoose} aria-pressed={active} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left hover:bg-raised">
        <CheckIcon className={`size-5 ${active ? "" : "invisible"}`} />
        <span className="truncate text-lg font-medium">{name}</span>
        <span className="tabular-nums text-muted">{count}</span>
      </button>
      {editHref && (
        <Link href={editHref} aria-label={`Edit ${name}`} className={iconButton}>
          <EditIcon className="size-4.5" />
        </Link>
      )}
    </li>
  );
}
