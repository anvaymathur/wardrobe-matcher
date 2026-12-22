// Opens the app when there's no connection. The page itself fills these caches
// (src/lib/offline/device.ts, which must use the same names and addresses); this
// only decides, per request, between the network and what's been kept.
const APP = "wardrobe-app";
const PHOTOS = "wardrobe-photos";
const NEW_PHOTOS = "wardrobe-new-photos";
const SHELL = "/offline";

// How long a connection gets before it counts as none, and how long it gets
// just after failing, so that every page of a tunnel isn't slow.
const WAIT = 6000;
const WAIT_AGAIN = 600;
const REMEMBER = 20_000;
let failedAt = 0;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const kept = (cache, key) => caches.match(key, { cacheName: cache, ignoreVary: true });

/** Ask the network, but only while there's hope. */
async function network(request) {
  if (!navigator.onLine) throw new Error("Offline");
  const wait = Date.now() - failedAt < REMEMBER ? WAIT_AGAIN : WAIT;
  try {
    const response = await Promise.race([fetch(request), new Promise((_, no) => setTimeout(() => no(new Error("Too slow")), wait))]);
    failedAt = 0;
    return response;
  } catch (err) {
    failedAt = Date.now();
    throw err;
  }
}

/** A page from the server, or the copy of the app that runs without one. */
async function page(request) {
  const shell = await kept(APP, SHELL);
  if (!shell) return fetch(request);
  try {
    const response = await network(request);
    return response.status >= 500 ? shell : response;
  } catch {
    return shell;
  }
}

/** The app's code never changes under the same address, so a kept copy is as good. */
const code = async (request) => (await kept(APP, request.url)) ?? fetch(request);

/** One size of each photo is kept, and stands in for any other. */
async function photo(request, src) {
  const copy = await kept(PHOTOS, `/saved-photo?src=${encodeURIComponent(src)}`);
  if (!copy) return fetch(request);
  try {
    const response = await network(request);
    // A photo from Blob is "opaque": its status can't be seen from here.
    return response.ok || response.type === "opaque" ? response : copy;
  } catch {
    return copy;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const here = url.origin === self.location.origin;
  const path = url.pathname;

  if (here && request.mode === "navigate") {
    if (path !== "/signin" && !path.startsWith("/api/")) event.respondWith(page(request));
  } else if (here && path.startsWith("/_next/static/")) {
    event.respondWith(code(request));
  } else if (here && path.startsWith("/local-photo/")) {
    // Taken offline and not uploaded yet.
    event.respondWith(kept(NEW_PHOTOS, path).then((found) => found ?? Response.error()));
  } else if (here && path === "/_next/image") {
    event.respondWith(photo(request, url.searchParams.get("url") ?? ""));
  } else if (request.destination === "image" && (path.startsWith("/uploads/") || url.hostname.endsWith(".blob.vercel-storage.com"))) {
    event.respondWith(photo(request, here ? path : request.url));
  }
});
