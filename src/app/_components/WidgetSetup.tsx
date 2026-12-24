"use client";

import { useState, type ReactNode } from "react";
import { makeWidgetLink, turnOffWidgetLink } from "@/lib/actions/widget";
import { scriptableWidget } from "@/lib/widgetScript";
import { SectionTitle } from "./ui/Page";
import { button, chip } from "./ui/styles";
import { useToast } from "./ui/Toast";
import { useSave } from "./ui/useSave";

const KINDS = { iphone: "iPhone", android: "Android", calendar: "Calendar" } as const;
type Kind = keyof typeof KINDS;

/** Make the private link, then show how to use it on each kind of phone. */
export function WidgetSetup({ madeOn }: { madeOn: string | null }) {
  const [token, setToken] = useState<string | null>(null);
  const [kind, setKind] = useState<Kind>("iphone");
  const { save, saving } = useSave();
  const toast = useToast();

  const make = () =>
    save(makeWidgetLink, {
      onSuccess: (link) => {
        setKind(/android/i.test(navigator.userAgent) ? "android" : "iphone");
        setToken(link.token);
      },
    });
  const turnOff = () =>
    save(turnOffWidgetLink, {
      onSuccess: () => {
        setToken(null);
        toast({ message: "Widget link turned off" });
      },
    });

  return (
    <div className="flex flex-col gap-8">
      {token ? (
        <Instructions token={token} kind={kind} onKind={setKind} />
      ) : (
        <section>
          <p className="text-muted">
            {madeOn
              ? `Your widget link has been on since ${madeOn}. To set up another phone, make a new link. The old one will stop working.`
              : "A widget can't sign in, so it uses a private link. Anyone with the link can see your planned outfits and notes, and nothing else. You can turn it off here."}
          </p>
          <button type="button" onClick={make} disabled={saving} className={`${button()} mt-4`}>
            {madeOn ? "Make a new link" : "Make my link"}
          </button>
        </section>
      )}
      {(token || madeOn) && (
        <button type="button" onClick={turnOff} disabled={saving} className={`${button("danger", "sm")} -ml-3 self-start`}>
          Turn off the widget link
        </button>
      )}
    </div>
  );
}

function Instructions({ token, kind, onKind }: { token: string; kind: Kind; onKind: (kind: Kind) => void }) {
  const origin = window.location.origin;
  const zone = encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const chosen = document.documentElement.dataset.theme;
  const theme = chosen === "light" || (chosen === "auto" && !window.matchMedia("(prefers-color-scheme: dark)").matches) ? "light" : "dark";
  const base = `${origin}/api/widget/${token}`;
  const picture = `${base}?tz=${zone}&theme=${theme}`;
  const calendar = `${base}/outfits.ics`;

  return (
    <>
      <section>
        <SectionTitle>How it looks</SectionTitle>
        {/* Made on the spot by our own server, so there's nothing to optimize. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${picture}&size=medium`} alt="Preview of the widget with your planned outfit" width={1092} height={510} className="w-full rounded-lg bg-raised" />
      </section>

      <section>
        <div className="mb-4 flex gap-2">
          {(Object.keys(KINDS) as Kind[]).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => onKind(k)} className={chip(kind === k)}>
              {KINDS[k]}
            </button>
          ))}
        </div>

        {kind === "iphone" && (
          <Steps>
            <li>
              Install <Outside href="https://apps.apple.com/app/scriptable/id1405459188">Scriptable</Outside> from the App Store.
            </li>
            <li>
              Copy the widget, then in Scriptable tap + and paste it. Name it Wardrobe.
              <CopyButton text={scriptableWidget(picture, origin)} label="Copy the widget" />
            </li>
            <li>Hold down on your home screen, add a Scriptable widget, then hold it, tap Edit Widget and choose Wardrobe.</li>
          </Steps>
        )}
        {kind === "android" && (
          <Steps>
            <li>
              Install a widget app that shows a picture from a web address, such as{" "}
              <Outside href="https://play.google.com/store/apps/details?id=com.ibuffed.webimagewidget">Web Image Widget</Outside>.
            </li>
            <li>
              Add its widget to your home screen and paste this address.
              <CopyButton text={`${picture}&size=medium`} label="Copy the address" />
            </li>
            <li>For a square widget, change the end of the address from medium to small.</li>
          </Steps>
        )}
        {kind === "calendar" && (
          <Steps>
            <li>
              On iPhone or Mac, {/* Opens the Calendar app, so it shouldn't open a tab. */}
              <a href={calendar.replace(/^https?:/, "webcal:")} className="font-semibold underline underline-offset-4">
                subscribe in one tap
              </a>. Your outfits also show in the Calendar widget.
            </li>
            <li>
              For Google Calendar, open it on a computer, choose Other calendars, then From URL, and paste this.
              <CopyButton text={calendar} label="Copy the calendar address" />
            </li>
            <li>Calendars check for changes on their own schedule, so a new plan can take hours to appear.</li>
          </Steps>
        )}
      </section>
      <p className="text-sm text-muted">Set it up before you leave: for safety, this link isn&apos;t shown again. You can always make a new one.</p>
    </>
  );
}

const Steps = ({ children }: { children: ReactNode }) => <ol className={"list-decimal space-y-5 pl-6 marker:font-bold"}>{children}</ol>;

const Outside = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
    {children}
  </a>
);

function CopyButton({ text, label }: { text: string; label: string }) {
  const toast = useToast();
  const [manual, setManual] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ message: "Copied" });
    } catch {
      setManual(true); // some browsers block copying; let them select it
    }
  };
  return (
    <span className="mt-2 block">
      <button type="button" onClick={copy} className={button("soft", "sm")}>
        {label}
      </button>
      {manual && <textarea readOnly value={text} rows={4} onFocus={(e) => e.target.select()} aria-label={label} className="mt-2 w-full rounded-lg border border-line bg-bg p-3 text-sm" />}
    </span>
  );
}
