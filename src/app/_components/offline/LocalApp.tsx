"use client";

import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { cookieJar } from "@/lib/cookies";
import * as q from "@/lib/offline/queries";
import type { Snapshot } from "@/lib/offline/snapshot";
import { readSwipeSettings } from "@/lib/swipe";
import { addDays, isValidKey, longDayName, todayKey, weekStartKey } from "@/lib/weekDates";
import { BulkAdd } from "../BulkAdd";
import { ClosetView } from "../ClosetView";
import { CollectionNotice } from "../CollectionNotice";
import { DeleteButton } from "../DeleteButton";
import { ItemForm } from "../ItemForm";
import { CollectionForm, OutfitForm } from "../OutfitForm";
import { ChatsScreen } from "../screens/ChatsScreen";
import { DayScreen } from "../screens/DayScreen";
import { InsightsScreen } from "../screens/InsightsScreen";
import { ItemScreen } from "../screens/ItemScreen";
import { OutfitScreen } from "../screens/OutfitScreen";
import { OutfitsScreen } from "../screens/OutfitsScreen";
import { PackScreen } from "../screens/PackScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { Empty, NothingHere, Page, Skeleton } from "../ui/Page";
import { WeekView } from "../WeekView";
import { SignOutButton } from "./SignOutButton";
import { useLocal } from "./useLocal";

// Chatting needs far more code than everything else here put together.
const StylistChat = dynamic(() => import("../StylistChat").then((m) => m.StylistChat));

type Screen = { title: string; show: ReactNode };

/** The collection chosen in the closet, if it still exists. */
const chosenCollection = (data: Snapshot) => data.collections.find((c) => c.id === cookieJar.get("collection")?.value) ?? null;

/** The page for an address, from the phone's copy. Each entry matches a page in
 * src/app; a new page needs one here to work offline. Null if there's no such
 * page, or what it's about is gone. */
function screenFor(path: string, search: URLSearchParams, data: Snapshot): Screen | null {
  const [area = "", id, action, ...more] = path.split("/").filter(Boolean).map(decodeURIComponent);
  if (more.length) return null;
  const page = [area, id && (["new", "import", "today", "widget"].includes(id) ? id : ":id"), action].filter(Boolean).join("/");
  const item = data.items.find((i) => i.id === id);
  const outfit = id ? q.outfit(data, id) : null;
  const collection = data.collections.find((c) => c.id === id);
  const closet = { href: "/", label: "Closet" };
  const today = todayKey();

  switch (page) {
    case "":
    case "offline":
      return {
        title: "Wardrobe",
        show: <ClosetView items={q.closetItems(data)} collections={q.collections(data)} initialCollectionId={chosenCollection(data)?.id ?? null} swipe={readSwipeSettings(cookieJar)} serverToday={today} plans={q.plansForRange(data, today, 1)} />,
      };
    case "items/new":
      return {
        title: "Add item",
        show: (
          <Page title="Add item" back={closet} width="narrow">
            <ItemForm />
          </Page>
        ),
      };
    case "items/import":
      return {
        title: "Add several",
        show: (
          <Page title="Add several" intro="Choose your photos and name them, then save them all." back={{ href: "/items/new", label: "Add item" }} width="narrow">
            <BulkAdd />
          </Page>
        ),
      };
    case "items/:id":
      return item ? { title: item.name, show: <ItemScreen item={item} {...q.matchEditorData(data, item)} {...q.itemUsage(data, item.id)} today={today} /> } : null;
    case "items/:id/edit":
      return item
        ? {
            title: "Edit item",
            show: (
              <Page title="Edit item" back={{ href: `/items/${item.id}`, label: item.name }} width="narrow">
                <ItemForm item={item} />
              </Page>
            ),
          }
        : null;
    case "outfits":
      return { title: "Outfits", show: <OutfitsScreen outfits={q.outfits(data)} /> };
    case "outfits/new": {
      const only = chosenCollection(data);
      const items = q.pickerItems(data, only?.id);
      const startWith = items.filter((i) => i.id === search.get("with")).map((i) => i.id);
      return {
        title: "New outfit",
        show: (
          <Page title="New outfit" back={{ href: "/outfits", label: "Outfits" }}>
            {only && <CollectionNotice name={only.name} />}
            <OutfitForm items={items} matches={q.matchMap(data)} startWith={startWith} />
          </Page>
        ),
      };
    }
    case "outfits/:id":
      return outfit ? { title: outfit.name, show: <OutfitScreen outfit={outfit} plans={q.plansForRange(data, today, 2)} today={today} /> } : null;
    case "outfits/:id/edit":
      return outfit
        ? {
            title: "Edit outfit",
            show: (
              <Page title="Edit outfit" back={{ href: `/outfits/${outfit.id}`, label: outfit.name }}>
                <OutfitForm items={q.pickerItems(data)} matches={q.matchMap(data)} outfit={{ ...outfit, itemIds: outfit.items.map((i) => i.id) }} />
              </Page>
            ),
          }
        : null;
    case "collections/new":
      return {
        title: "New collection",
        show: (
          <Page title="New collection" intro="Pick the items to include, like what you're packing for a trip." back={closet}>
            <CollectionForm items={q.pickerItems(data)} />
          </Page>
        ),
      };
    case "collections/:id/edit":
      return collection
        ? {
            title: "Edit collection",
            show: (
              <Page title="Edit collection" back={closet} action={<DeleteButton kind="collection" id={collection.id} name={collection.name} then="/" />}>
                <CollectionForm items={q.pickerItems(data)} collection={collection} />
              </Page>
            ),
          }
        : null;
    case "collections/:id/pack":
      return collection ? { title: "Packing list", show: <PackScreen id={collection.id} name={collection.name} items={q.pickerItems(data, collection.id)} /> } : null;
    case "week": {
      const start = search.get("start");
      const week = weekStartKey(isValidKey(start) ? start : today);
      return {
        title: "Week",
        show: (
          <Page width="wide">
            <WeekView initialStart={week} serverToday={today} initialPlans={q.plansForRange(data, addDays(week, -7), 3)} />
          </Page>
        ),
      };
    }
    case "week/today":
    case "week/:id": {
      const date = id === "today" ? today : id;
      if (!isValidKey(date)) return null;
      const plans = q.plansForRange(data, weekStartKey(date), 1);
      return {
        title: longDayName(date),
        show: <DayScreen date={date} items={q.pickerItems(data)} outfits={q.outfits(data)} plans={plans} matches={q.matchMap(data)} blocked={q.weekBlocks(data, date)} />,
      };
    }
    case "assistant":
      return { title: "Stylist", show: <ChatsScreen threads={data.threads.map((t) => ({ ...t, updatedAt: new Date(t.updatedAt) }))} /> };
    case "assistant/new":
    case "assistant/:id": {
      const thread = id === "new" ? null : data.threads.find((t) => t.id === id);
      if (thread === undefined) return null;
      const tag = search.get("tag");
      return {
        title: thread ? "Chat" : "New chat",
        show: (
          <Page title={thread ? undefined : "New chat"} back={{ href: "/assistant", label: "Stylist" }}>
            <StylistChat threadId={thread?.id ?? null} initialMessages={thread?.messages ?? []} items={q.pickerItems(data)} initialTagIds={tag ? [tag] : []} />
          </Page>
        ),
      };
    }
    case "insights":
      return { title: "What you wear", show: <InsightsScreen items={q.closetItems(data)} wears={q.wears(data)} today={today} /> };
    case "settings":
      return { title: "Settings", show: <SettingsScreen jar={cookieJar} collections={q.collections(data)} used={null} email={data.email} signOut={<SignOutButton />} /> };
    case "settings/widget":
      return {
        title: "Widget",
        show: (
          <Page title="Widget" back={{ href: "/settings", label: "Settings" }} width="narrow">
            <Empty title="This needs a connection">Widget links are made on the server. Come back when you&apos;re online.</Empty>
          </Page>
        ),
      };
    default:
      return null;
  }
}

/** Every page, drawn from the phone's copy of the data. `preview` means the
 * server's page is on its way and will take over. `at` is a page other than the
 * one in the address bar. */
export default function LocalApp({ preview = false, at }: { preview?: boolean; at?: { path: string; search: string } }) {
  const herePath = usePathname();
  const hereSearch = useSearchParams();
  const path = at?.path ?? herePath;
  const search = at ? new URLSearchParams(at.search) : hereSearch;
  const view = useLocal((l) => l.view);
  useLocal((l) => l.turn); // drawn again when a setting changes
  const screen = view && screenFor(path, search, view);

  useEffect(() => {
    if (view && !preview) document.title = !screen ? "Nothing here" : screen.title === "Wardrobe" ? "Wardrobe" : `${screen.title} · Wardrobe`;
  });

  // The address that was opened is about to be put back.
  if (typeof window !== "undefined" && "__openedAt" in window) return <Skeleton />;
  if (!view) return <NoCopyYet />;
  return (
    <div key={path} className="contents">
      {screen?.show ?? (preview ? <Skeleton /> : <Gone />)}
    </div>
  );
}

/** After a moment, so that deleting something doesn't flash this on the way out. */
function Gone() {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(setSure, 400, true);
    return () => window.clearTimeout(timer);
  }, []);
  return sure ? <NothingHere /> : null;
}

function NoCopyYet() {
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(setWaited, 4000, true);
    return () => window.clearTimeout(timer);
  }, []);
  if (!waited) return <Skeleton />;
  return (
    <Page>
      <Empty title="You're offline">Your closet isn&apos;t on this phone yet. Open the app once with a connection and it will work without one after that.</Empty>
    </Page>
  );
}
