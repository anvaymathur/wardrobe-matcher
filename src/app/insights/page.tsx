import type { Metadata } from "next";
import { InsightsScreen } from "@/app/_components/screens/InsightsScreen";
import { getClosetItems } from "@/lib/items";
import { getWears } from "@/lib/planner";
import { getToday } from "@/lib/today";

export const metadata: Metadata = { title: "What you wear" };

export default async function InsightsPage() {
  const [items, wears, today] = await Promise.all([getClosetItems(), getWears(), getToday()]);
  return <InsightsScreen items={items} wears={wears} today={today} />;
}
