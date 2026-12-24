"use client";

import dynamic from "next/dynamic";
import Link from "@/app/_components/ui/Link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { isShellDocument, unmarkReady } from "@/lib/offline/device";
import { arrived, canGoOffline, dismissProblems, getLocal, goingTo, leaveShell, openLocally, start } from "@/lib/offline/store";
import { Skeleton } from "../ui/Page";
import { Sheet } from "../ui/Sheet";
import { button } from "../ui/styles";
import { useToast } from "../ui/Toast";
import { useLocal } from "./useLocal";

// Only downloaded when it's needed. The kept page (Shell.tsx) always needs it.
const LocalApp = dynamic(() => import("./LocalApp"), { loading: Skeleton });

// The same thing once it's here, to draw without a pause.
let ReadyApp: typeof LocalApp | null = null;
const getReady = () => import("./LocalApp").then((m) => (ReadyApp = m.default));

/** Shown the moment something is tapped, while the server makes the page: the
 * same page from the phone's copy, or grey boxes if there's no copy yet. */
export function Preview() {
  const view = useLocal((l) => l.view);
  if (!view || !ReadyApp) return <Skeleton />;
  return (
    <div className="preview contents" aria-busy>
      <ReadyApp preview />
    </div>
  );
}

/** The page that was just tapped, from the phone's copy, over the one it was
 * tapped on. That one stays as it was underneath, so going back finds the same
 * place in it. Gone as soon as the server's page (or `Preview`) arrives. */
function Going() {
  const going = useLocal((l) => l.going);
  const view = useLocal((l) => l.view);
  const path = usePathname();
  useEffect(arrived, [path]);
  if (going?.from !== path) return null;
  return (
    <div className="preview fixed inset-0 z-30 overflow-hidden bg-bg pt-[env(safe-area-inset-top)] sm:pt-18" aria-busy>
      {view && ReadyApp ? <ReadyApp preview at={going} /> : <Skeleton />}
    </div>
  );
}

/**
 * Wraps every page. Gets this phone ready to work offline, and once the app has
 * gone local, shows pages from the phone's copy in place of the server's.
 */
export function Offline({ userId, children }: { userId: string | null; children: ReactNode }) {
  const showing = useLocal((l) => l.showing);
  const signIn = usePathname() === "/signin";

  useEffect(() => {
    // Development serves code that changes under the same address, so keeping it
    // would show old versions. `npm run demo -- --built` works offline.
    if (process.env.NODE_ENV !== "production" || !userId || !canGoOffline()) return;
    // Once this page has settled, get ready to show the next one instantly.
    const timer = window.setTimeout(() => void getReady().catch(() => {}), isShellDocument() ? 0 : 1200);
    const stop = start(userId);
    return () => {
      window.clearTimeout(timer);
      stop();
    };
  }, [userId]);
  // Whoever signs in next must not be shown the last person's closet.
  useEffect(() => {
    if (signIn && "caches" in window) void unmarkReady().catch(() => {});
  }, [signIn]);
  useLocalLinks();

  return (
    <>
      {!signIn && <Status />}
      {showing && !signIn && !isShellDocument() ? <LocalApp /> : children}
      {!signIn && <Going />}
    </>
  );
}

/** While local, links open from the phone's copy instead of asking the server. */
function useLocalLinks() {
  const toast = useToast();
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.origin !== window.location.origin || (link.target && link.target !== "_self")) return;
      if (link.pathname.startsWith("/api/")) {
        if (getLocal().online && navigator.onLine) return;
        event.preventDefault();
        toast({ message: "That needs a connection.", error: true });
      } else if (getLocal().local && link.pathname !== "/signin" && !leaveShell()) {
        event.preventDefault(); // Next's own links notice, and leave it to us
        openLocally(link.pathname + link.search);
      } else if (link.pathname !== "/signin" && !link.hasAttribute("download")) {
        goingTo(link.href);
      }
    };
    // First, before the links themselves hear about it.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [toast]);
}

const changes = (n: number) => (n === 1 ? "1 change" : `${n} changes`);

/** One line at the top when the connection or unsent changes need mentioning. */
function Status() {
  const online = useLocal((l) => l.online);
  const waiting = useLocal((l) => l.waiting);
  const sending = useLocal((l) => l.sending);
  const signedOut = useLocal((l) => l.signedOut);
  const problems = useLocal((l) => l.problems);
  const [reading, setReading] = useState(false);
  // Most changes are sent in a moment. Only mention the ones that aren't.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!sending) return;
    const timer = window.setTimeout(setSlow, 2000, true);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [sending]);

  const link = "font-semibold underline underline-offset-4";
  let message: ReactNode = null;
  if (problems.length > 0) {
    message = (
      <>
        {changes(problems.length)} couldn&apos;t be saved.{" "}
        <button type="button" onClick={() => setReading(true)} className={link}>
          See why
        </button>
      </>
    );
  } else if (signedOut && waiting > 0) {
    message = (
      <>
        <Link href="/signin" className={link}>
          Sign in
        </Link>{" "}
        to save {changes(waiting)}
      </>
    );
  } else if (!online) {
    message = waiting > 0 ? `Offline. ${changes(waiting)} will be sent when you're back.` : "Offline. You can keep going.";
  } else if (waiting > 0 && sending && slow) {
    message = `Sending ${changes(waiting)}…`;
  }

  return (
    <>
      <div role="status">{message && <p className="bg-raised px-4 py-2 text-center text-[0.9375rem] font-medium">{message}</p>}</div>
      <Sheet
        open={reading && problems.length > 0}
        onClose={() => setReading(false)}
        title="Not saved"
        footer={
          <button
            type="button"
            onClick={() => {
              setReading(false);
              void dismissProblems();
            }}
            className={`${button()} w-full`}
          >
            OK
          </button>
        }
      >
        <p className="text-muted">These were made offline, and something had changed by the time they were sent.</p>
        <ul className="mt-3 flex flex-col gap-2">
          {problems.map((problem, i) => (
            <li key={i}>{problem}</li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
