import { assetsIn } from "./assets";

// The parts of the app kept on the phone: its code and its photos. Names and
// addresses here must match public/sw.js, which hands them out.
const APP = "wardrobe-app";
const PHOTOS = "wardrobe-photos";
const NEW_PHOTOS = "wardrobe-new-photos";
const READY = "wardrobe-ready";
const SHELL = "/offline";
const FILES = "/kept-files";

const LOCAL_PHOTO = "/local-photo/";
/** A photo that's only on this phone so far. */
export const isLocalPhoto = (path: string | null | undefined): path is string => Boolean(path?.startsWith(LOCAL_PHOTO));

const savedPhoto = (src: string) => `/saved-photo?src=${encodeURIComponent(src)}`;
/** One size does for everything: it's what a phone shows two across. */
const photoAddress = (src: string) => (src.endsWith(".gif") ? src : `/_next/image?url=${encodeURIComponent(src)}&w=640&q=75`);

/** Run `task` over a list, a few at a time. */
async function eachOf<T>(list: T[], task: (value: T) => Promise<void>, together = 4) {
  const queue = [...list];
  await Promise.all(
    Array.from({ length: together }, async () => {
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) await task(next);
    }),
  );
}

/** Runs before anything else in the kept page: marks it as the offline one, and
 * uses the current theme and day rather than those from when it was kept.
 *
 * Next notes which page belongs to the address it starts at. That's /offline
 * here, whatever address was opened, so the real one is put aside until it has
 * (`restoreAddress`). Otherwise opening that page later is slow. */
const MARK = `<script>window.__offlineShell=1;window.__openedAt=location.pathname+location.search+location.hash;history.replaceState(history.state,"","/offline");(d=>{d.theme=(/(?:^|; )theme=(light|dark)/.exec(document.cookie)||[])[1]||"auto";d.day=new Date().getDay()})(document.documentElement.dataset)</script>`;

/** Is this document the kept page, rather than one the server just made? */
export const isShellDocument = () => typeof window !== "undefined" && "__offlineShell" in window;
/** The kept page stays open while normal pages come and go inside it. */
export function setShellDocument(on: boolean) {
  const marked = window as { __offlineShell?: 1 };
  if (on) marked.__offlineShell = 1;
  else delete marked.__offlineShell;
}

/** The kept page has started: go to the address that was actually opened. */
export function restoreAddress() {
  const opened = window as { __openedAt?: string };
  if (opened.__openedAt === undefined) return;
  window.history.replaceState(null, "", opened.__openedAt);
  delete opened.__openedAt;
}

/** Let the closet, week and outfits open from the phone's copy straight away,
 * without waiting for the server (see public/sw.js). */
export const markReady = async () => (await caches.open(READY)).put("/ready", new Response(String(Date.now())));
/** Ask the server first again. Says whether that's a change. */
export const unmarkReady = () => caches.delete(READY);

/** Keep the latest version of the app itself. The page goes in last, so a half
 * finished update leaves the previous version working. */
export async function saveApp(): Promise<void> {
  const res = await fetch(SHELL, { cache: "no-store" });
  if (!res.ok || res.redirected) return;
  const html = await res.text();
  const cache = await caches.open(APP);
  const wanted = new Set<string>();

  let next = assetsIn(html, SHELL);
  while (next.length) {
    const found: string[] = [];
    for (const url of next) wanted.add(url);
    await eachOf(next, async (url) => {
      let file = await cache.match(url);
      if (!file) {
        file = await fetch(url);
        if (!file.ok) throw new Error(`${url} returned ${file.status}`);
        await cache.put(url, file.clone());
      }
      if (!url.includes(".woff")) found.push(...assetsIn(await file.text(), url));
    });
    next = [...new Set(found)].filter((url) => !wanted.has(url));
  }
  // The version on screen may be the one before this. It can still ask for its
  // files, and the site no longer has them.
  const before: string[] = await cache.match(FILES).then((r) => r?.json() ?? [], () => []);
  await cache.put(SHELL, new Response(html.replace(/<head[^>]*>/, (head) => head + MARK), { headers: { "Content-Type": "text/html; charset=utf-8" } }));
  for (const { url } of await cache.keys()) {
    const { pathname } = new URL(url);
    if (pathname !== SHELL && !wanted.has(pathname) && !before.includes(pathname)) await cache.delete(url);
  }
  await cache.put(FILES, Response.json([...wanted]));
}

/** Keep one copy of every photo, and drop those no longer used. Stops once
 * `wantedStill` says no. */
export async function savePhotos(photos: string[], wantedStill: () => boolean): Promise<void> {
  if (!wantedStill()) return;
  const cache = await caches.open(PHOTOS);
  const wanted = new Map(photos.filter((src) => !isLocalPhoto(src)).map((src) => [savedPhoto(src), src]));
  const have = new Set((await cache.keys()).map(({ url }) => url.slice(new URL(url).origin.length)));
  for (const key of have) if (!wanted.has(key)) await cache.delete(key);
  await eachOf([...wanted].filter(([key]) => !have.has(key)), async ([key, src]) => {
    if (!wantedStill()) return;
    // If the resized one isn't available, the original will do.
    const res = await fetch(photoAddress(src)).then((r) => (r.ok ? r : fetch(src)), () => null);
    const photo = res?.ok ? await res.blob() : null;
    if (photo && wantedStill()) await cache.put(key, new Response(photo));
  }, 3);
}

export const countPhotos = async () => (await (await caches.open(PHOTOS)).keys()).length;

/** Put a new photo aside until it can be uploaded. Returns its address here. */
export async function keepPhoto(photo: File): Promise<string> {
  const path = `${LOCAL_PHOTO}${crypto.randomUUID()}/${encodeURIComponent(photo.name)}`;
  await (await caches.open(NEW_PHOTOS)).put(path, new Response(photo, { headers: { "Content-Type": photo.type } }));
  return path;
}
export async function readKeptPhoto(path: string): Promise<File | null> {
  const found = await (await caches.open(NEW_PHOTOS)).match(path);
  if (!found) return null;
  const blob = await found.blob();
  return new File([blob], decodeURIComponent(path.split("/").pop() ?? "photo.jpg"), { type: blob.type });
}
/** After uploading, file it with the other photos so it's still there offline. */
export async function photoUploaded(path: string, url: string): Promise<void> {
  const waiting = await caches.open(NEW_PHOTOS);
  const found = await waiting.match(path);
  if (found) await (await caches.open(PHOTOS)).put(savedPhoto(url), found);
  await waiting.delete(path);
}

/** Take everything of someone's off this phone. The app's own code can stay. */
export async function forgetPhotos(): Promise<void> {
  await Promise.all([caches.delete(PHOTOS), caches.delete(NEW_PHOTOS)]);
}
