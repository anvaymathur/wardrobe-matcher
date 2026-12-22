import type { Metadata } from "next";
import { ChatsScreen } from "@/app/_components/screens/ChatsScreen";
import { listThreads } from "@/lib/chat";
import { requireUserId } from "@/lib/currentUser";

export const metadata: Metadata = { title: "Stylist" };

export default async function StylistPage() {
  return <ChatsScreen threads={await listThreads(await requireUserId())} />;
}
