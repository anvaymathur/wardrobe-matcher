import { redirect } from "next/navigation";
import { getToday } from "@/lib/today";

/** A fixed address for today's plan, for app shortcuts and widgets. */
export default async function TodayPage() {
  redirect(`/week/${await getToday()}`);
}
