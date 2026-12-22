import { cookies } from "next/headers";
import { getActiveCollection, getCollections } from "@/lib/collections";
import { getClosetItems } from "@/lib/items";
import { readSwipeSettings } from "@/lib/swipe";
import { ClosetView } from "./_components/ClosetView";

export default async function ClosetPage() {
  const [items, collections, active, jar] = await Promise.all([
    getClosetItems(),
    getCollections(),
    getActiveCollection(),
    cookies(),
  ]);
  return (
    <ClosetView items={items} collections={collections} initialCollectionId={active?.id ?? null} swipe={readSwipeSettings(jar)} />
  );
}
