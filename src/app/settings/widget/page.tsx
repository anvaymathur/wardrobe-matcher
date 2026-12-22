import type { Metadata } from "next";
import { WidgetSetup } from "@/app/_components/WidgetSetup";
import { Page } from "@/app/_components/ui/Page";
import { requireUserId } from "@/lib/currentUser";
import { getWidgetLink } from "@/lib/widget";

export const metadata: Metadata = { title: "Widget" };

const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

export default async function WidgetPage() {
  const link = await getWidgetLink(await requireUserId());
  return (
    <Page title="Widget" intro="See today's outfit on your home screen or in your calendar. From 8pm it shows tomorrow's." back={{ href: "/settings", label: "Settings" }} width="narrow">
      <WidgetSetup madeOn={link ? date.format(link.createdAt) : null} />
    </Page>
  );
}
