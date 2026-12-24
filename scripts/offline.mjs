/**
 * Use the last `next build` in a real browser with the server switched off:
 * `npm run offline`. Opens every page, makes changes, switches the server back
 * on, and checks they arrived. Takes well under a minute; skipped if there's no
 * Chrome or Edge on the computer. `--shots <folder>` also saves screenshots.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { openBrowser } from "./browser.mjs";
import { startBuilt, wait } from "./built-app.mjs";
import { COOKIE, prepareDemo } from "./demo-data.mjs";

const PORT = 3300;
const BASE = `http://localhost:${PORT}`;
const shots = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;

const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

// Every page, with something only the finished page shows.
const PAGES = [
  ["/", "Blue Oxford shirt"],
  ["/?q=boots", "Brown boots"],
  ["/items/new", "Add and start another"],
  ["/items/import", "Choose photos"],
  ["/items/oxford", "Goes with"],
  ["/items/oxford/edit", "Save changes"],
  ["/outfits", "Office Friday"],
  ["/outfits/new", "Save outfit"],
  ["/outfits/o1", "Roll the sleeves"],
  ["/outfits/o1/edit", "Edit outfit"],
  ["/collections/new", "Pick the items to include"],
  ["/collections/c1/edit", "Edit collection"],
  ["/collections/c1/pack", "Tick things off"],
  ["/week", "This week"],
  ["/week/today", "Save plan"],
  [`/week/${day(1)}`, "Save plan"],
  ["/assistant", "What goes with this?"],
  ["/assistant/new", "Put together an outfit"],
  ["/assistant/t1", "Raw denim"],
  ["/insights", "Worn the most"],
  ["/settings", "ready to use offline"],
  ["/settings/widget", "This needs a connection"],
  ["/items/nope", "Nothing here"],
];

const [browser, { env, token, otherToken }] = await Promise.all([openBrowser(), prepareDemo("prisma/preview-offline.db")]);
if (!browser) {
  console.log("SKIP  offline (no Chrome or Edge here; set CHROME_PATH to use another)");
  process.exit(0);
}
let server = await startBuilt(PORT, env);
const { run, until, sees, tap, type, open } = browser;
const failures = [];
const expect = (ok, message) => ok || failures.push(message);
const account = async (init) => (await fetch(`${BASE}/api/sync`, { headers: { cookie: `${COOKIE}=${token}` }, ...init })).json();
const STATE = `const db = await new Promise((done) => { const r = indexedDB.open("wardrobe", 1); r.onsuccess = () => done(r.result); });
    const state = await new Promise((done) => { const r = db.transaction("saved").objectStore("saved").get("state"); r.onsuccess = () => done(r.result); });
    db.close();`;
const sent = () => until("everything to be sent", `${STATE} return state.outbox.length === 0 && !/Offline|Sending/.test(document.querySelector("main [role=status]").innerText)`);
const synced = () => until("this phone's copy", `return navigator.locks.request("wardrobe-sync", () => true)`);
/** A change made on another device. */
const elsewhere = (name, args) => account({ method: "POST", headers: { cookie: `${COOKIE}=${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ userId: "demo", changes: [{ id: "x", name, args }] }) });
/** What a phone does in airplane mode: the page is told, and nothing loads. */
const airplane = (offline) => browser.send("Network.emulateNetworkConditions", { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
const reconnect = async () => {
  server = await startBuilt(PORT, env);
  await airplane(false);
  await run(`window.dispatchEvent(new Event("online"))`);
};
const shot = async (name) => {
  if (!shots) return;
  mkdirSync(shots, { recursive: true });
  await wait(400);
  writeFileSync(path.join(shots, `${name}.png`), await browser.screenshot());
};

// Vercel's photo storage isn't reachable from here, so stand in for it.
let uploads = 0;
browser.on("Fetch.requestPaused", ({ requestId, request }) => {
  const reply = (body) =>
    browser.send("Fetch.fulfillRequest", {
      requestId,
      responseCode: 200,
      responseHeaders: [["content-type", "application/json"], ["access-control-allow-origin", "*"], ["access-control-allow-headers", "*"], ["access-control-allow-methods", "*"]].map(([name, value]) => ({ name, value })),
      body: Buffer.from(JSON.stringify(body)).toString("base64"),
    });
  if (request.url.includes("/api/blob/upload")) {
    // Fail like a real request while the server is off.
    void fetch(`${BASE}/signin`).then(
      () => reply({ type: "blob.generate-client-token", clientToken: "vercel_blob_client_demo_token" }),
      () => browser.send("Fetch.failRequest", { requestId, errorReason: "ConnectionRefused" }),
    );
  } else {
    if (request.method === "PUT") uploads++;
    void reply({ url: "https://demo.public.blob.vercel-storage.com/items/new.jpg", downloadUrl: "x", pathname: "items/new.jpg", contentType: "image/jpeg", contentDisposition: "inline" });
  }
});
const errors = [];
browser.on("Runtime.exceptionThrown", ({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text));
browser.on("Runtime.consoleAPICalled", ({ type, args }) => {
  const text = args.map((a) => a.value ?? a.description).join(" ");
  if (type === "error" && /React error|hydrat/i.test(text)) errors.push(text);
});

try {
  await browser.send("Fetch.enable", { patterns: [{ urlPattern: "*/api/blob/upload*" }, { urlPattern: "https://vercel.com/api/blob*" }] });
  await browser.send("Network.setCookie", { name: COOKIE, value: token, url: BASE, httpOnly: true });

  // Online once, and the phone gets ready by itself.
  await open(`${BASE}/`);
  const photos = (await account()).items.filter((i) => i.imagePath).length;
  await until("the phone to be ready", `return (await caches.match("/offline")) && (await (await caches.open("wardrobe-photos")).keys()).length === ${photos}`, 30_000);

  // On a slow connection, a tap shows the page before the server has answered.
  await wait(1500);
  await browser.send("Network.emulateNetworkConditions", { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 });
  await tap("Outfits");
  await until("the outfits, straight from the phone", `return document.querySelector(".preview")?.innerText.includes("Office Friday")`, 1200);
  await until("the server's page to take over", `return !document.querySelector(".preview") && document.body.innerText.includes("Office Friday")`);
  await airplane(false);
  await tap("Closet");
  await until("the closet", `return !document.querySelector(".preview") && document.querySelector('[aria-label="Favorite White tee"]')`);

  // The connection goes while a page from the server is open.
  server.stop();
  await tap("Favorite White tee");
  await until("the star to stay on", `return document.querySelector('[aria-label="Favorite White tee"]').ariaPressed === "true"`);
  await sees("1 change will be sent");
  await shot("closet");

  // Every page opens at its own address, with its photos.
  for (const [url, text] of PAGES) {
    await open(BASE + url).catch((err) => failures.push(err.message));
    await sees(text).catch((err) => failures.push(`${url}: ${err.message}`));
  }
  await open(`${BASE}/outfits/o1`);
  await until("its photos", `const all = [...document.querySelectorAll("main img")]; return all.length === 3 && all.every((i) => i.complete && i.naturalWidth)`);
  expect((await run(`return document.fonts.check("16px " + getComputedStyle(document.body).fontFamily.split(",")[0])`)) === true, "the font isn't kept");
  await shot("outfit");

  // Links open without a page load.
  await run(`window.samePage = true`);
  await tap("Closet");
  await tap("Add item");
  await sees("Add and start another");

  // Add an item with a photo.
  await run(`
    const canvas = Object.assign(document.createElement("canvas"), { width: 40, height: 40 });
    canvas.getContext("2d").fillRect(0, 0, 40, 40);
    const files = new DataTransfer();
    files.items.add(new File([await new Promise((done) => canvas.toBlob(done, "image/jpeg"))], "my shirt.jpg", { type: "image/jpeg" }));
    const input = document.querySelector("input[type=file]");
    input.files = files.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  `);
  await sees("Change photo");
  await type("Blue Oxford shirt", "Train tee");
  await tap("Top");
  await tap("t-shirt");
  await browser.send("Page.bringToFront");
  await run(`document.querySelector("form button[type=submit]").click()`);
  await until("the new item's page", `return location.pathname.startsWith("/items/") && document.querySelector("h1")?.innerText === "Train tee"`);
  await until("its photo, from the phone", `return document.querySelector('main img[alt="Train tee"]')?.naturalWidth === 40`);
  const itemId = await run(`return location.pathname.split("/")[2]`);

  // Match it, wash it, make an outfit with it and plan that for today.
  await tap("In the wash");
  await run(`[...document.querySelectorAll("section button[aria-pressed=false]")].find((b) => b.innerText.includes("Raw denim jeans")).click()`);
  await sees("Best match");
  await tap("Build an outfit");
  await type("Weekend casual", "Train outfit");
  await tap("Save outfit");
  await until("the outfit's page", `return document.querySelector("h1")?.innerText === "Train outfit"`);
  await tap("Wear it on…");
  await run(`[...document.querySelectorAll("dialog li button")].find((b) => b.innerText.startsWith("Tomorrow")).click()`);
  await tap("See week");
  await until("it on the week", `return document.querySelector('a[aria-label^="Edit"] img[alt="Train tee"]')`);
  await shot("week");

  // Swap today with tomorrow. (On a Sunday those are in different weeks.)
  if (new Date().getDay() !== 0) {
    const label = (date) => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date)).replace(",", "");
    await tap(`More for ${label(day(0))}`);
    await tap("Swap with another day");
    await until("somewhere to swap to", `return [...document.querySelectorAll("button")].some((b) => b.innerText === "Swap with this")`);
    await run(`[...document.querySelectorAll("a[aria-label='Edit ${label(day(1))}']")].find((a) => !a.closest("[inert]")).closest("li").querySelector("button").click()`);
  } else await run(`location.href = "/outfits"`);
  expect((await run(`return window.samePage`)) === true || new Date().getDay() === 0, "a link loaded a whole page while offline");

  // Closing and opening the app loses nothing.
  await open(`${BASE}/items/${itemId}`);
  await sees("Train tee");
  await until("its photo again", `return document.querySelector('main img[alt="Train tee"]')?.naturalWidth === 40`);
  await sees("will be sent when you're back");

  // Back online: it all arrives, once.
  await reconnect();
  await sent();
  const after = await account();
  const item = after.items.find((i) => i.id === itemId);
  const plan = (date) => after.plans.find((p) => p.date === date);
  expect(after.items.find((i) => i.id === "tee").favorite, "the favorite didn't arrive");
  expect(item?.imagePath === "https://demo.public.blob.vercel-storage.com/items/new.jpg" && uploads === 1, `the photo didn't arrive (${uploads} uploads, ${item?.imagePath})`);
  expect(item?.away === "WASH", "the wash didn't arrive");
  expect(after.pairings.some((p) => [p.itemAId, p.itemBId].includes(itemId)), "the match didn't arrive");
  expect(after.outfits.filter((o) => o.name === "Train outfit" && o.itemIds.includes(itemId)).length === 1, "the outfit didn't arrive once");
  const [now, next] = new Date().getDay() !== 0 ? [plan(day(0)), plan(day(1))] : [plan(day(1)), plan(day(0))];
  expect(now?.itemIds.join() === itemId && next?.note === "Dinner with Sam after work", `the swap didn't arrive: ${JSON.stringify([now, next])}`);

  // The stylist is back too, without leaving a page that was opened offline.
  await run(`document.querySelector("[aria-label=\\"What's the occasion?\\"]") ?? history.pushState(null, "", "/outfits/new")`);
  await tap("Suggest");
  await until("an idea from the stylist", `return [...document.querySelectorAll("button")].some((b) => b.innerText === "Use this")`);
  await run(`history.pushState(null, "", "/assistant/t1")`);
  await tap("Carry on");
  await until("the chat, ready to use", `return !window.__offlineShell && document.querySelector('[placeholder="Ask the stylist"]')`);

  // The next page opened comes from the server again.
  await tap("Outfits");
  await until("a normal page", `return !window.__offlineShell && location.pathname === "/outfits" && document.body.innerText.includes("Train outfit")`);

  // Opened again, it starts from the phone's copy and then catches up.
  await synced();
  await until("the phone to be ready again", `return caches.match("/ready")`);
  await elsewhere("setFavorite", ["bomber", true]);
  await elsewhere("savePlan", [day(0), { itemIds: ["boots"], note: "Changed on the laptop" }]);
  for (const [url, text] of [["/week", "Changed on the laptop"], ["/", "Changed on the laptop"]]) {
    await open(BASE + url);
    expect(await run(`return "__offlineShell" in window`), `${url} waited for the server`);
    await sees(text);
    expect((await run(`return location.pathname`)) === url, `${url} opened at the wrong address`);
  }
  await until("the new star", `return document.querySelector('[aria-label="Favorite Olive bomber"]').ariaPressed === "true"`);
  // Saving there reaches the server.
  await tap("Favorite Olive bomber");
  await sent();
  expect(!(await account()).items.find((i) => i.id === "bomber").favorite, "a change made on the kept page didn't arrive");
  // From there on it's the normal app, and going back finds the same place.
  await run(`window.samePage = true; window.scrollTo(0, 300)`);
  const place = await run(`return window.scrollY`);
  await run(`document.querySelector('main a[href="/items/boots"]').click()`);
  await until("the item, from the server", `return !document.querySelector(".preview") && !window.__offlineShell && document.querySelector("h1")?.innerText === "Brown boots"`);
  await run(`history.back()`);
  await until("the closet again, in the same place", `return location.pathname === "/" && document.querySelector('main a[href="/items/boots"]') && Math.abs(window.scrollY - ${place}) < 5`);
  await tap("Week");
  await until("the week, from the server", `return !document.querySelector(".preview") && !window.__offlineShell && document.body.innerText.includes("Changed on the laptop")`);
  expect(place > 0 && (await run(`return window.samePage`)) === true, "moving on from the kept page loaded a whole page");

  // Signed out by time passing: the closet isn't left open, or opened again.
  await browser.send("Network.deleteCookies", { name: COOKIE, url: BASE });
  await browser.send("Page.navigate", { url: `${BASE}/` });
  await until("the sign-in page", `return location.pathname === "/signin" && !(await caches.has("wardrobe-ready"))`);
  // Someone else signs in on this phone. They must never see what was here.
  await browser.send("Network.setCookie", { name: COOKIE, value: otherToken, url: BASE, httpOnly: true });
  await browser.send("Page.addScriptToEvaluateOnNewDocument", { source: `new MutationObserver(() => { if (document.body?.innerText.includes("Blue Oxford shirt")) sessionStorage.setItem("leak", location.href); }).observe(document, { childList: true, subtree: true });` });
  await open(`${BASE}/`);
  await sees("Your closet is empty");
  await until("the last person's things to go", `${STATE} return state.data?.userId === "other" && state.data.items.length === 0`);
  // And back, this time without the sign-in page in between.
  await until("the phone to be ready for them", `return caches.match("/ready")`);
  expect((await run(`return sessionStorage.getItem("leak")`)) === null, "someone else saw the last person's closet");
  await browser.send("Network.setCookie", { name: COOKIE, value: token, url: BASE, httpOnly: true });
  await open(`${BASE}/`);
  await sees("Blue Oxford shirt");

  // Something deleted elsewhere while this phone was editing it.
  await open(`${BASE}/items/hoodie/edit`);
  await sees("Save changes");
  await synced();
  await elsewhere("deleteItem", ["hoodie"]);
  server.stop();
  await airplane(true);
  await sees("Offline. You can keep going.");
  await type("light blue", "dark "); // goes in front of "gray"
  await tap("Save changes");
  await sees("dark gray");
  await reconnect();
  await sees("1 change couldn't be saved");
  await tap("See why");
  await sees("Heather gray hoodie with the zip: That item no longer exists");
  await sees("Nothing here"); // the page behind has caught up
  await shot("problem");
  await tap("OK");
  await until("the message to go", `return !document.body.innerText.includes("couldn't be saved")`);

  // Signing out takes everything off the phone.
  await open(`${BASE}/settings`);
  await sees("ready to use offline");
  await shot("settings");
  await tap("Sign out");
  await until("the sign-in page", `return location.pathname === "/signin"`);
  const left = await run(`
    ${STATE}
    return { data: state?.data ?? null, photos: await caches.has("wardrobe-photos"), ready: await caches.has("wardrobe-ready") };
  `);
  expect(left.data === null && !left.photos && !left.ready, `signing out left things behind: ${JSON.stringify(left).slice(0, 200)}`);
  expect(errors.length === 0, `errors in the page:\n${[...new Set(errors)].join("\n")}`);
} catch (err) {
  failures.push(err.message);
  if (errors.length) failures.push(...new Set(errors));
  await shot("failure").catch(() => {});
} finally {
  server.stop();
  await browser.close();
}

if (failures.length) {
  console.error(`FAIL  offline\n${failures.join("\n\n")}\n\nServer log:\n${server.log().slice(-1500)}`);
  process.exit(1);
}
console.log(`PASS  offline (${PAGES.length} pages with the server off, then changes sent)`);
process.exit(0);
