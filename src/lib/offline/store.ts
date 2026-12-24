import { uploadPhoto } from "@/lib/uploadPhoto";
import { applyChange, subjectOf, type Change } from "./changes";
import { NOTHING, readSaved, updateSaved, type Queued, type Saved } from "./db";
import { forgetPhotos, isLocalPhoto, isShellDocument, markReady, photoUploaded, readKeptPhoto, restoreAddress, saveApp, savePhotos, setShellDocument, unmarkReady } from "./device";
import type { Snapshot } from "./snapshot";
import type { SyncResult } from "@/app/api/sync/route";

/**
 * The app's memory of what's on the phone, and the sending of changes made
 * without a connection.
 *
 * Normally pages come from the server and changes go straight to it. When that
 * isn't possible the app "goes local": pages are drawn from the phone's copy and
 * changes wait in the outbox. It stays local until everything has been sent and
 * someone next opens a page.
 *
 * The closet, week and outfits also start out local, connection or not: the kept
 * page opens at once, and what's new is fetched while it's already on screen.
 */
export type Local = {
  /** The data with waiting changes included. Null until this phone has a copy. */
  view: Snapshot | null;
  waiting: number;
  problems: string[];
  fetchedAt: number;
  /** Changes go to the outbox and links open from the phone's copy. */
  local: boolean;
  /** The page on screen is drawn from the phone's copy. */
  showing: boolean;
  /** Counts redraws asked for, after a setting changes. */
  turn: number;
  online: boolean;
  sending: boolean;
  /** There are changes waiting, but the session has run out. */
  signedOut: boolean;
  /** The page that was just tapped, and the one it was tapped on. */
  going: { from: string; path: string; search: string } | null;
};

const START: Local = { view: null, waiting: 0, problems: [], fetchedAt: 0, local: false, showing: false, turn: 0, online: true, sending: false, signedOut: false, going: null };

let now: Local = START;
const listeners = new Set<() => void>();
export const getLocal = () => now;
export const getServerLocal = () => START;
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
function set(change: Partial<Local>) {
  now = { ...now, ...change };
  for (const listener of listeners) listener();
}

/** Replay the outbox over the server's data. One that no longer makes sense (its
 * item was deleted elsewhere, say) is skipped; the server will say why. */
export function withOutbox({ data, outbox }: Pick<Saved, "data" | "outbox">): Snapshot | null {
  return (
    data &&
    outbox.reduce((view, change) => {
      try {
        return applyChange(view, change, change.at);
      } catch {
        return view;
      }
    }, data)
  );
}

const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("wardrobe");
function adopt(saved: Saved) {
  set({ view: withOutbox(saved), waiting: saved.outbox.length, problems: saved.problems, fetchedAt: saved.fetchedAt, ...(saved.outbox.length ? { local: true } : {}) });
}
async function save(change: (saved: Saved) => Saved) {
  const saved = await updateSaved(change);
  adopt(saved);
  channel?.postMessage("changed"); // other open tabs
  return saved;
}

// --- Changes -----------------------------------------------------------------

/** Goes up when someone's things are taken off the phone. Work that began before
 * that must not put them back. */
let era = 0;
/** Signing out: nothing more is kept in this tab. */
let leaving = false;
let writes = 0; // so a copy fetched while something was being saved isn't trusted

/** Keep changes to send later. Throws `UserError` if they aren't allowed. */
export async function keepChanges(make: (data: Snapshot) => Change[]): Promise<void> {
  const at = new Date().toISOString();
  await save((saved) => {
    const view = withOutbox(saved);
    if (!view) throw new Error("This phone has no copy of the closet yet");
    const changes = make(view);
    changes.reduce((data, change) => applyChange(data, change, at), view); // refuse now, not later
    return { ...saved, outbox: [...saved.outbox, ...changes.map((c): Queued => ({ ...c, id: crypto.randomUUID(), at }))] };
  });
  set({ local: true });
  void sync();
}

/** The server has made these changes: make them to the phone's copy too. */
export async function alreadySaved(make: (data: Snapshot) => Change[]): Promise<void> {
  writes++;
  if (!now.view) return;
  const at = new Date().toISOString();
  try {
    await save((saved) => (saved.data ? { ...saved, data: make(saved.data).reduce((data, c) => applyChange(data, c, at), saved.data) } : saved));
    photosSoon();
  } catch (err) {
    console.warn("[offline] the copy on this phone is behind until it's next fetched", err);
  }
}

let photoTimer: number | undefined;
/** Shortly, bring the kept photos in line with the closet. */
function photosSoon() {
  const { connection } = navigator as { connection?: { saveData?: boolean } };
  if (connection?.saveData) return;
  window.clearTimeout(photoTimer);
  photoTimer = window.setTimeout(() => {
    if (!now.view || !now.online) return;
    const began = era;
    savePhotos(now.view.items.flatMap((i) => i.imagePath ?? []), () => era === began && !leaving).catch((err) => console.warn("[offline] photos", err));
  }, 1500);
}

export const dismissProblems = () => save((saved) => ({ ...saved, problems: [] }));

// --- Sending -----------------------------------------------------------------

const BATCH = 20;
const PHOTO_TRIES = 3;
const FRESH = 5 * 60_000;
const RETRY = 30_000;

class SignedOut extends Error {}
class OtherAccount extends Error {}

async function ask<T>(init: RequestInit = {}): Promise<T> {
  const res = await fetch("/api/sync", { cache: "no-store", signal: AbortSignal.timeout(30_000), ...init });
  if (res.status === 401) throw new SignedOut();
  if (res.status === 409) throw new OtherAccount();
  if (!res.ok) throw new Error(`Sync returned ${res.status}`);
  return res.json() as Promise<T>;
}

/** Can the site be reached at all? Tells a bad photo from a bad connection. */
export const reachable = () =>
  fetch("/manifest.webmanifest", { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false);

const photoOf = (change: Queued): string | null => {
  const input = change.name === "createItem" ? change.args[0] : change.name === "updateItem" ? change.args[1] : null;
  return isLocalPhoto(input?.imageUrl) ? input.imageUrl : null;
};
/** The same change, with its photo's address replaced (or, if null, left out). */
function withPhoto(change: Queued, imageUrl: string | undefined): Queued {
  if (change.name === "createItem") return { ...change, args: [{ ...change.args[0], imageUrl }] };
  if (change.name === "updateItem") return { ...change, args: [change.args[0], { ...change.args[1], imageUrl }] };
  return change;
}

/** Upload a waiting photo. One that keeps failing while everything else works is
 * let go, so it can't hold up the changes behind it. */
async function sendPhoto(change: Queued, path: string) {
  const replace = (next: (c: Queued) => Queued, problem?: string) =>
    save((saved) => ({ ...saved, outbox: saved.outbox.map((c) => (c.id === change.id ? next(c) : c)), problems: problem ? [...saved.problems, problem] : saved.problems }));
  const name = change.name === "createItem" ? change.args[0].name : change.name === "updateItem" ? change.args[1].name : "";
  const giveUp = () => replace((c) => withPhoto(c, undefined), `The photo for ${name} couldn't be uploaded. Add it again from the item's page.`);

  const photo = await readKeptPhoto(path);
  if (!photo) return giveUp();
  try {
    const url = await uploadPhoto(photo, AbortSignal.timeout(90_000));
    await photoUploaded(path, url);
    await replace((c) => withPhoto(c, url));
  } catch (err) {
    if (!(await reachable())) throw err;
    if ((change.tries ?? 0) + 1 >= PHOTO_TRIES) return giveUp();
    await replace((c) => ({ ...c, tries: (c.tries ?? 0) + 1 }));
    throw err;
  }
}

async function sendOutbox(): Promise<void> {
  for (;;) {
    const { data, outbox } = await readSaved();
    if (!data || outbox.length === 0) return;
    set({ sending: true });
    const path = photoOf(outbox[0]);
    if (path) {
      await sendPhoto(outbox[0], path);
      continue;
    }
    const untilPhoto = outbox.findIndex((c) => photoOf(c));
    const batch = outbox.slice(0, Math.min(BATCH, untilPhoto === -1 ? BATCH : untilPhoto));
    const results = await ask<SyncResult[]>({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: data.userId, changes: batch.map(({ id, name, args }) => ({ id, name, args })) }),
    });
    if (results.length === 0) throw new Error("The server couldn't save just now");
    writes++;
    const answers = new Map(results.map((r) => [r.id, r]));
    await save((saved) => {
      const sent = saved.outbox.filter((c) => answers.has(c.id));
      const good = sent.filter((c) => !answers.get(c.id)?.error);
      const before = withOutbox(saved) ?? data;
      const refused = sent.flatMap((c) => {
        const { error } = answers.get(c.id)!;
        return error ? [`${subjectOf(before, c)}: ${error}`] : [];
      });
      return {
        ...saved,
        data: withOutbox({ data: saved.data, outbox: good }),
        outbox: saved.outbox.filter((c) => !answers.has(c.id)),
        problems: [...saved.problems, ...refused],
        fetchedAt: refused.length ? 0 : saved.fetchedAt, // something here is out of date
      };
    });
  }
}

async function fetchCopy(): Promise<void> {
  for (let i = 0; i < 3; i++) {
    const before = writes;
    const began = era;
    const data = await ask<Snapshot>();
    if (writes !== before) continue; // something was saved meanwhile
    const saved = await readSaved();
    if (saved.data && saved.data.userId !== data.userId) throw new OtherAccount();
    await save((s) => (era === began && !leaving ? { ...s, data, fetchedAt: Date.now() } : s));
    return;
  }
}

/** The server has answered since this page opened. */
let confirmed = false;

/** Opened from the phone's copy, but it can't be used after all (signed out, or
 * someone else's): load this page again, this time from the server. */
async function startOver(): Promise<boolean> {
  const wasReady = await unmarkReady();
  if (!wasReady || !isShellDocument() || !navigator.onLine) return false;
  restoreAddress();
  window.location.reload();
  return true;
}

let running: Promise<void> | null = null;
let again = false;
let retry: number | undefined;

/** Send what's waiting, then bring the phone's copy up to date. */
export function sync({ fresh = false }: { fresh?: boolean } = {}): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  const run = async () => {
    window.clearTimeout(retry);
    if (leaving) return;
    if (!navigator.onLine) return set({ online: false });
    try {
      await sendOutbox();
      if (fresh || Date.now() - now.fetchedAt > FRESH) await fetchCopy();
      confirmed = true;
      set({ online: true, signedOut: false });
      photosSoon();
    } catch (err) {
      if (err instanceof SignedOut) {
        set({ online: true, signedOut: true });
        // With changes waiting, stay and offer to sign in.
        if (now.waiting) await unmarkReady();
        else await startOver();
      } else if (err instanceof OtherAccount) {
        const reload = startOver(); // before forgetting, which removes the mark too
        await forget();
        await reload;
      }
      else {
        console.warn("[offline]", err);
        set({ online: false });
        retry = window.setTimeout(() => void sync(), RETRY);
      }
    } finally {
      set({ sending: false });
    }
  };
  // One tab at a time, or both would send the same changes.
  running = Promise.resolve("locks" in navigator ? navigator.locks.request("wardrobe-sync", run) : run()).finally(() => {
    running = null;
    if (again && now.waiting) void sync();
    again = false;
  });
  return running;
}

// --- Starting and stopping ---------------------------------------------------

export const canGoOffline = () => typeof navigator !== "undefined" && "serviceWorker" in navigator && "caches" in window && "indexedDB" in window;

/** Remove everything of this person's from the phone. */
async function forget(): Promise<void> {
  era++;
  await Promise.all([updateSaved(() => NOTHING), forgetPhotos(), unmarkReady()]);
  adopt(NOTHING);
  channel?.postMessage("changed");
}

/** For signing out: take everything off the phone, here and in other tabs, and
 * let nothing already under way bring it back. */
export async function leave(): Promise<void> {
  leaving = true;
  channel?.postMessage("leaving");
  await forget();
}

// The kept page has nothing to show until this is read, so don't wait to be asked.
let early = isShellDocument() ? readSaved().catch(() => null) : null;

/** Get this phone ready to work offline, and send anything that's waiting. */
export function start(userId: string): () => void {
  const onMessage = ({ data }: MessageEvent) => {
    if (data === "leaving") leaving = true;
    else void readSaved().then(adopt, () => {});
  };
  const onOnline = () => void sync();
  const onOffline = () => set({ online: false });
  const onVisible = () => document.visibilityState === "visible" && void sync();

  void (async () => {
    let saved = (await early) ?? (await readSaved());
    early = null;
    // Someone else used this phone before, and didn't sign out.
    if (saved.data && saved.data.userId !== userId) {
      await forget();
      saved = NOTHING;
    }
    const local = isShellDocument() || saved.outbox.length > 0;
    set({ local, showing: local, online: navigator.onLine });
    adopt(saved);
    await navigator.serviceWorker.register("/sw.js");
    if (!saved.data && (await startOver())) return;
    await sync({ fresh: true });
    if (!now.online || now.signedOut || !now.view) return;
    await saveApp();
    if (!leaving) await markReady();
    // On the home screen, ask the phone not to clear this when space runs low.
    if (window.matchMedia("(display-mode: standalone)").matches) await navigator.storage?.persist?.();
  })().catch((err) => console.warn("[offline] not ready", err));

  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  document.addEventListener("visibilitychange", onVisible);
  channel?.addEventListener("message", onMessage);
  return () => {
    window.clearTimeout(retry);
    window.clearTimeout(photoTimer);
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
    document.removeEventListener("visibilitychange", onVisible);
    channel?.removeEventListener("message", onMessage);
  };
}

/** Draw the page from the phone's copy from now on, or draw it again. */
export const showLocal = () => set({ showing: true, turn: now.turn + 1 });

/** Everything's sent and the site can be reached, so normal pages can come back. */
const canLeave = () => confirmed && now.online && navigator.onLine && now.waiting === 0 && !now.sending && !now.signedOut;

/** The kept page is on screen: it's drawn from the phone's copy. */
export function enterShell() {
  setShellDocument(true);
  set({ local: true, showing: true });
  queueMicrotask(restoreAddress); // once Next is listening for address changes
}
/** Before moving on from the kept page: if the next page can come from the server
 * as usual, stop being local and say so. */
export function leaveShell(): boolean {
  if (!isShellDocument() || !canLeave()) return false;
  setShellDocument(false);
  set({ local: false, showing: false });
  return true;
}

let arriving: number | undefined;
/** A page from the server was asked for: until it's here, show the phone's copy. */
export function goingTo(href: string) {
  const { origin, pathname, search } = new URL(href, window.location.href);
  if (origin !== window.location.origin || pathname === window.location.pathname) return;
  window.clearTimeout(arriving);
  arriving = window.setTimeout(arrived, 10_000); // it isn't coming
  set({ going: { from: window.location.pathname, path: pathname, search } });
}
export function arrived() {
  window.clearTimeout(arriving);
  if (now.going) set({ going: null });
}

/** While local, move to another page. Once everything's sent and the site can be
 * reached, that goes back to normal pages; until then it opens instantly. */
export function openLocally(href: string, replace = false) {
  if (canLeave()) {
    if (replace) window.location.replace(href);
    else window.location.assign(href);
    return;
  }
  window.history[replace ? "replaceState" : "pushState"](null, "", href);
  showLocal();
  window.scrollTo(0, 0);
}
