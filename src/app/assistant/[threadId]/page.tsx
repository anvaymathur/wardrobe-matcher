import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StylistChat } from "@/app/_components/StylistChat";
import { Page } from "@/app/_components/ui/Page";
import { getThread } from "@/lib/chat";
import { requireUserId } from "@/lib/currentUser";
import { getItems } from "@/lib/items";

export const metadata: Metadata = { title: "Chat" };

export default async function ChatPage({ params }: { params: Promise<{ threadId: string }> }) {
  const [{ threadId }, userId] = await Promise.all([params, requireUserId()]);
  const [thread, items] = await Promise.all([getThread(userId, threadId), getItems()]);
  if (!thread) notFound();
  return (
    <Page back={{ href: "/assistant", label: "Stylist" }}>
      <StylistChat threadId={thread.id} initialMessages={thread.messages} items={items} />
    </Page>
  );
}
