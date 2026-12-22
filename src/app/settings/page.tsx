import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import type { ReactNode } from "react";
import { WeatherSetting } from "@/app/_components/Weather";
import { StylistCheck } from "@/app/_components/StylistCheck";
import { DeleteButton } from "@/app/_components/DeleteButton";
import { StylistPhotosToggle, SwipeSettingsForm, ThemeToggle } from "@/app/_components/SettingsControls";
import { ChevronRightIcon, PlusIcon } from "@/app/_components/ui/icons";
import { Page, SectionTitle } from "@/app/_components/ui/Page";
import { button, panel } from "@/app/_components/ui/styles";
import { auth, signOut } from "@/auth";
import { getAiUsage } from "@/lib/ai/guard";
import { LIMITS } from "@/lib/ai/models";
import { getCollections } from "@/lib/collections";
import { requireUserId } from "@/lib/currentUser";
import { readSwipeSettings } from "@/lib/swipe";

export const metadata: Metadata = { title: "Settings" };

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <div className={`${panel} px-4 py-2`}>{children}</div>
      {note && <p className="mt-2 text-sm text-muted">{note}</p>}
    </section>
  );
}

const row = "flex min-h-12 items-center justify-between gap-3";

export default async function SettingsPage() {
  const [session, collections, used, jar] = await Promise.all([auth(), getCollections(), requireUserId().then(getAiUsage), cookies()]);
  return (
    <Page title="Settings" width="narrow">
      <div className="flex flex-col gap-8">
        <Section title="Look">
          <div className={row}>
            <span>Theme</span>
            <ThemeToggle initial={jar.get("theme")?.value === "light" ? "light" : "dark"} />
          </div>
        </Section>

        <Section title="Swiping in the closet" note="What happens when you swipe an item sideways.">
          <SwipeSettingsForm initial={readSwipeSettings(jar)} />
        </Section>

        <Section title="Weather" note="Uses your rough location, which stays on this device and is only sent to the forecast service, Open-Meteo.">
          <WeatherSetting />
        </Section>

        <Section title="On your phone">
          <Link href="/settings/widget" className={row}>
            <span>Home screen widget and calendar</span>
            <ChevronRightIcon className="size-4 text-muted" />
          </Link>
        </Section>

        <Section title="Collections" note="Deleting a collection keeps its items in your closet.">
          <ul className="divide-y divide-line">
            {collections.map((c) => (
              <li key={c.id} className="flex items-center">
                <Link href={`/collections/${c.id}/edit`} className="flex min-h-12 min-w-0 flex-1 items-center gap-2">
                  <span className="truncate font-medium">{c.name}</span>
                  <span className="text-sm text-muted">{c.itemCount}</span>
                  <ChevronRightIcon className="size-4 text-muted" />
                </Link>
                <DeleteButton kind="collection" id={c.id} name={c.name} iconOnly />
              </li>
            ))}
            <li className="py-1">
              <Link href="/collections/new" className={`${button("quiet", "sm")} -ml-3`}>
                <PlusIcon className="size-4.5" /> New collection
              </Link>
            </li>
          </ul>
        </Section>

        <Section title="Stylist" note="The stylist runs on free AI from Google, with Groq as a backup. Google may keep and review what it's sent, including photos, so leave out anything private.">
          <StylistPhotosToggle initial={jar.get("stylistPhotos")?.value !== "off"} />
          <div className={row}>
            <span>Requests used today</span>
            <span className="tabular-nums text-muted">
              {used} of {LIMITS.dailyRequests}
            </span>
          </div>
          <StylistCheck />
        </Section>

        <Section title="Your data" note="Items, matches, outfits, plans and collections in one file. Photos are included as links.">
          <a href="/api/export" download className={row}>
            <span>Download everything</span>
            <ChevronRightIcon className="size-4 text-muted" />
          </a>
        </Section>

        <Section title="Account">
          <div className={row}>
            <span className="truncate">{session?.user?.email ?? "Signed in"}</span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/signin" });
              }}
            >
              <button type="submit" className={button("soft", "sm")}>
                Sign out
              </button>
            </form>
          </div>
        </Section>
      </div>
    </Page>
  );
}
