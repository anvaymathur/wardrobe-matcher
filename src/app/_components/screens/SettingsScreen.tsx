import Link from "@/app/_components/ui/Link";
import type { ReactNode } from "react";
import { DeleteButton } from "@/app/_components/DeleteButton";
import { OfflineSetting } from "@/app/_components/offline/OfflineSetting";
import { StylistPhotosToggle, SwipeSettingsForm, ThemeToggle } from "@/app/_components/SettingsControls";
import { StylistCheck } from "@/app/_components/StylistCheck";
import { ChevronRightIcon, PlusIcon } from "@/app/_components/ui/icons";
import { Page, SettingsSection as Section } from "@/app/_components/ui/Page";
import { button } from "@/app/_components/ui/styles";
import { WeatherSetting } from "@/app/_components/Weather";
import { LIMITS } from "@/lib/ai/models";
import { readSwipeSettings } from "@/lib/swipe";
import { readTheme } from "@/lib/theme";

const row = "flex min-h-12 items-center justify-between gap-3";

export function SettingsScreen({
  jar,
  collections,
  used,
  email,
  signOut,
}: {
  /** Where the settings themselves are kept. */
  jar: { get(name: string): { value: string } | undefined };
  collections: { id: string; name: string; itemCount: number }[];
  /** Stylist requests today, or null if that can't be known. */
  used: number | null;
  email: string | null;
  signOut: ReactNode;
}) {
  return (
    <Page title="Settings" back={{ href: "/", label: "Closet" }} width="narrow">
      <div className="flex flex-col divide-y divide-line [&>*]:py-6 [&>:first-child]:pt-0">
        <Section title="Look" note="Auto follows your device.">
          <div className={row}>
            <span>Theme</span>
            <ThemeToggle initial={readTheme(jar.get("theme")?.value)} />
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
                  <span className="tabular-nums text-muted">{c.itemCount}</span>
                  <ChevronRightIcon className="size-4 text-muted" />
                </Link>
                <DeleteButton kind="collection" id={c.id} name={c.name} iconOnly />
              </li>
            ))}
            <li className="py-1">
              <Link href="/collections/new" className={`${button("quiet", "sm")} -ml-4`}>
                <PlusIcon className="size-4.5" /> New collection
              </Link>
            </li>
          </ul>
        </Section>

        <Section title="Stylist" note="The stylist runs on free AI from Google, with Groq as a backup. Google may keep and review what it's sent, including photos, so leave out anything private.">
          <StylistPhotosToggle initial={jar.get("stylistPhotos")?.value !== "off"} />
          {used !== null && (
            <div className={row}>
              <span>Requests used today</span>
              <span className="tabular-nums text-muted">
                {used} of {LIMITS.dailyRequests}
              </span>
            </div>
          )}
          <StylistCheck />
        </Section>

        <OfflineSetting />

        <Section title="Your data" note="Items, matches, outfits, plans and collections in one file. Photos are included as links.">
          <a href="/api/export" download className={row}>
            <span>Download everything</span>
            <ChevronRightIcon className="size-4 text-muted" />
          </a>
        </Section>

        <Section title="Account">
          <div className={row}>
            <span className="truncate">{email ?? "Signed in"}</span>
            {signOut}
          </div>
        </Section>
      </div>
    </Page>
  );
}
