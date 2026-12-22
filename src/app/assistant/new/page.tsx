import type { Metadata } from "next";
import { StylistChat } from "@/app/_components/StylistChat";
import { Page } from "@/app/_components/ui/Page";
import { getItems } from "@/lib/items";

export const metadata: Metadata = { title: "New chat" };

export default async function NewChatPage({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const [{ tag }, items] = await Promise.all([searchParams, getItems()]);
  return (
    <Page title="New chat" back={{ href: "/assistant", label: "Stylist" }}>
      <StylistChat threadId={null} initialMessages={[]} items={items} initialTagIds={tag ? [tag] : []} />
    </Page>
  );
}
