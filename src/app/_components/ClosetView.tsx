"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useNav } from "./offline/useLocal";
import { useDeferredValue, useMemo, useState } from "react";
import { deleteItem, setAway, setFavorite } from "@/lib/offline/saves";
import { filterCloset, NO_FILTER, readFilter, SORTS, writeFilter, type ClosetFilter, type Sort } from "@/lib/closetFilter";
import { setCookie } from "@/lib/cookies";
import type { ClosetItem } from "@/lib/items";
import type { SwipeAction, SwipeSettings } from "@/lib/swipe";
import { AWAY, CATEGORIES, categoryPlural, type Away } from "@/lib/types";
import { FavoriteButton } from "./FavoriteButton";
import { ItemPhoto } from "./ItemPhoto";
import { Swipeable } from "./Swipeable";
import { ChartIcon, CheckIcon, ChevronDownIcon, EditIcon, PlusIcon, SearchIcon, StarIcon, TrashIcon, WashIcon } from "./ui/icons";
import { Empty, Page } from "./ui/Page";
import { ConfirmSheet, Sheet } from "./ui/Sheet";
import { button, chip } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";

type Collection = { id: string; name: string; itemCount: number };

/** The closet. Every item is already in the browser, so searching, filtering
 * and switching collections are instant. */
export function ClosetView({
  items,
  collections,
  initialCollectionId,
  swipe,
}: {
  items: ClosetItem[];
  collections: Collection[];
  initialCollectionId: string | null;
  swipe: SwipeSettings;
}) {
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

  if (items.length === 0) {
    return (
      <Page title="Closet" width="wide">
        <Empty title="Your closet is empty" action={<div className="flex flex-wrap justify-center gap-2"><Link href="/items/import" className={button()}>Add several photos</Link><Link href="/items/new" className={button("soft")}>Add one item</Link></div>}>
          Start with a few tops and bottoms you wear a lot, then match them up.
        </Empty>
      </Page>
    );
  }

  return (
    <Page
      width="wide"
      title={
        <h1 className="min-w-0">
          <button
            type="button"
            onClick={() => setChoosing(true)}
            aria-haspopup="dialog"
            className="flex max-w-full items-center gap-1 font-display text-[1.75rem] font-semibold leading-tight tracking-tight"
          >
            <span className="truncate">{collection?.name ?? "Closet"}</span>
            <ChevronDownIcon className="mt-1 size-5 text-muted" />
          </button>
        </h1>
      }
      action={
        <div className="flex items-center gap-2">
          <Link href="/insights" aria-label="What you wear" className="grid size-11 place-items-center rounded-xl text-muted hover:bg-raised hover:text-ink">
            <ChartIcon />
          </Link>
          <Link href="/items/new" className={`${button()} max-sm:hidden`}>
            <PlusIcon /> Add item
          </Link>
        </div>
      }
    >
      <search className="block">
        <label className="flex items-center gap-2.5 rounded-xl border border-line bg-surface pl-3.5 focus-within:border-accent">
          <SearchIcon className="size-4.5 text-muted" />
          <input
            type="search"
            value={filter.q}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Search by name, type or color"
            aria-label="Search your closet"
            className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 outline-none placeholder:text-muted/70"
          />
        </label>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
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
              No matches yet <span className="opacity-70">{unmatched}</span>
            </button>
          )}
          {(Object.keys(AWAY) as Away[]).map((away) => {
            const active = filter.away === away;
            return (
              (awayCount(away) > 0 || active) && (
                <button key={away} type="button" aria-pressed={active} onClick={() => update({ away: active ? null : away })} className={chip(active)}>
                  {AWAY[away]} <span className="opacity-70">{awayCount(away)}</span>
                </button>
              )
            );
          })}
        </div>
      </search>

      {collection && (
        <Link href={`/collections/${collection.id}/pack`} className={`${button("soft", "sm")} mt-3`}>
          <CheckIcon className="size-4.5" /> Packing list
        </Link>
      )}

      <div className="mb-3 mt-3 flex min-h-9 items-center justify-between text-sm text-muted">
        <p aria-live="polite">
          {shown.length} {shown.length === 1 ? "item" : "items"}
          {filtering && (
            <button type="button" onClick={() => update({ ...NO_FILTER, sort: filter.sort })} className="ml-2 min-h-9 font-medium text-accent">
              Clear filters
            </button>
          )}
        </p>
        <select value={filter.sort} aria-label="Sort by" onChange={(e) => update({ sort: e.target.value as Sort })} className="min-h-9 bg-bg pl-2 text-right font-medium text-ink outline-none">
          {Object.entries(SORTS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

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
          className={`${button("soft")} mb-4`}
        >
          <WashIcon /> Washing&apos;s done
        </button>
      )}

      {shown.length === 0 ? (
        <Empty title={filtering ? "Nothing matches" : "This collection is empty"}>
          {filtering ? "Try fewer filters or a different word." : "Edit the collection to put some items in it."}
        </Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((item, i) => (
            <li key={item.id} className="min-w-0">
              <Swipeable
                onSwipeLeft={swipe.left === "none" ? undefined : () => runSwipe(swipe.left, item)}
                onSwipeRight={swipe.right === "none" ? undefined : () => runSwipe(swipe.right, item)}
                behind={<SwipeHints swipe={swipe} />}
              >
                <Link href={`/items/${item.id}`} className="block rounded-2xl bg-bg">
                  <ItemPhoto item={item} eager={i < 4} sizes="(min-width: 1024px) 250px, (min-width: 640px) 33vw, 50vw" className="aspect-square rounded-2xl" />
                  <span className="mt-2 block truncate px-0.5 font-medium leading-snug">{item.name}</span>
                  <span className="block truncate px-0.5 text-sm text-muted">
                    {item.color ? `${item.color} ` : ""}
                    {item.subtype}
                  </span>
                </Link>
                <span className="absolute right-2 top-2">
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
        <p className="mt-3 text-sm text-muted">A collection is a smaller closet, like what you&apos;re packing for a trip.</p>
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
  wash: { Icon: WashIcon, tone: "text-accent" },
  favorite: { Icon: StarIcon, tone: "text-stitch" },
  edit: { Icon: EditIcon, tone: "text-accent" },
  delete: { Icon: TrashIcon, tone: "text-danger" },
} as const;

function SwipeHints({ swipe }: { swipe: SwipeSettings }) {
  // Swiping right uncovers the left edge, and the other way round.
  return ([["right", "left-5"], ["left", "right-5"]] as const).map(([side, position]) => {
    const action = swipe[side];
    if (action === "none") return null;
    const { Icon, tone } = HINT[action];
    return (
      <span key={side} aria-hidden className={`absolute top-[calc(50%-2.75rem)] ${position} ${tone}`}>
        <Icon className="size-7" />
      </span>
    );
  });
}

function CollectionRow({ name, count, active, onChoose, editHref }: { name: string; count: number; active: boolean; onChoose: () => void; editHref?: string }) {
  return (
    <li className="flex items-center">
      <button type="button" onClick={onChoose} aria-pressed={active} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-xl px-2 text-left hover:bg-raised">
        <CheckIcon className={`size-5 text-accent ${active ? "" : "invisible"}`} />
        <span className="truncate font-medium">{name}</span>
        <span className="text-sm text-muted">{count}</span>
      </button>
      {editHref && (
        <Link href={editHref} aria-label={`Edit ${name}`} className="grid size-11 place-items-center rounded-xl text-muted hover:bg-raised">
          <EditIcon className="size-4.5" />
        </Link>
      )}
    </li>
  );
}
