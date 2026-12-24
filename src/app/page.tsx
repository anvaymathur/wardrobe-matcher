import { cookies } from "next/headers";
import { getActiveCollection, getCollections } from "@/lib/collections";
import { getClosetItems } from "@/lib/items";
import { getPlansForRange } from "@/lib/planner";
import { readSwipeSettings } from "@/lib/swipe";
import { getToday } from "@/lib/today";
import { ClosetView } from "./_components/ClosetView";

export default async function ClosetPage() {
  const [items, collections, active, jar, { today, plans }] = await Promise.all([
    getClosetItems(),
    getCollections(),
    getActiveCollection(),
    cookies(),
    getToday().then(async (today) => ({ today, plans: await getPlansForRange(today, 1) })),
  ]);
  return (
    <ClosetView
      items={items}
      collections={collections}
      initialCollectionId={active?.id ?? null}
      swipe={readSwipeSettings(jar)}
      serverToday={today}
      plans={plans}
    />
  );
}
