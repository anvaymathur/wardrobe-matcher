import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SignOutButton } from "@/app/_components/offline/SignOutButton";
import { SettingsScreen } from "@/app/_components/screens/SettingsScreen";
import { auth, signOut } from "@/auth";
import { getAiUsage } from "@/lib/ai/guard";
import { getCollections } from "@/lib/collections";
import { requireUserId } from "@/lib/currentUser";

export const metadata: Metadata = { title: "Settings" };

async function leave() {
  "use server";
  await signOut({ redirectTo: "/signin" });
}

export default async function SettingsPage() {
  const [session, collections, used, jar] = await Promise.all([auth(), getCollections(), requireUserId().then(getAiUsage), cookies()]);
  return <SettingsScreen jar={jar} collections={collections} used={used} email={session?.user?.email ?? null} signOut={<SignOutButton signOut={leave} />} />;
}
