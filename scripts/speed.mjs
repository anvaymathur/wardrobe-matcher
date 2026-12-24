/**
 * How heavy and how quick the last `next build` is on a slow connection:
 * `npm run speed`. Opens the main pages in a real browser with nothing kept from
 * before, then moves between tabs like someone who has used the app already.
 *
 * Only the connection is slowed. Chrome's processor slowdown is wildly off when
 * this computer is busy, so compare two builds one after the other, twice.
 */
import { openBrowser } from "./browser.mjs";
import { startBuilt } from "./built-app.mjs";
import { COOKIE, prepareDemo } from "./demo-data.mjs";

const PORT = 3400;
const PAGES = ["/signin", "/", "/week", "/items/oxford", "/outfits", "/assistant/new"];
const TABS = [["Week", "/week"], ["Outfits", "/outfits"], ["Closet", "/"], ["Week", "/week"]];

const [browser, { env, token }] = await Promise.all([openBrowser(), prepareDemo("prisma/preview-speed.db")]);
if (!browser) {
  console.log("SKIP  speed (no Chrome or Edge here)");
  process.exit(0);
}
const server = await startBuilt(PORT, env);
const kb = (n) => `${Math.round(n / 1024)}`;

let files = new Map();
browser.on("Network.responseReceived", ({ requestId, response, type }) => files.set(requestId, { type, url: response.url, size: 0 }));
browser.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => {
  const file = files.get(requestId);
  if (file) file.size = encodedDataLength;
});
const slow = () => browser.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });

try {
  await browser.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.__lcp = 0; window.__cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true });`,
  });
  // Keep the offline copy out of the way: it would download the whole app too.
  await browser.send("Network.setBypassServiceWorker", { bypass: true });
  await fetch(`${server.base}/`, { headers: { cookie: `${COOKIE}=${token}` } }); // warm up
  await slow();

  const rows = [];
  for (const path of PAGES) {
    await browser.send("Network.clearBrowserCache");
    await browser.send("Network.clearBrowserCookies");
    if (path !== "/signin") await browser.send("Network.setCookie", { name: COOKIE, value: token, url: server.base, httpOnly: true });
    await browser.open("about:blank");
    files = new Map();
    await browser.open(server.base + path);
    const loaded = [...files.values()];
    const sum = (test) => loaded.filter(test).reduce((n, f) => n + f.size, 0);
    await new Promise((r) => setTimeout(r, 400));
    const t = await browser.run(`
      const paint = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
      return { fcp: paint, lcp: window.__lcp, cls: window.__cls, load: performance.getEntriesByType("navigation")[0].loadEventEnd };`);
    rows.push({
      page: path,
      "first paint ms": Math.round(t.fcp),
      "main content ms": Math.round(t.lcp),
      "loaded ms": Math.round(t.load),
      shift: +t.cls.toFixed(3),
      "html kB": kb(sum((f) => f.type === "Document")),
      "js kB": kb(sum((f) => f.type === "Script")),
      "css kB": kb(sum((f) => f.type === "Stylesheet")),
      "font kB": kb(sum((f) => f.type === "Font")),
    });
  }
  console.table(rows);

  // Now a phone that has been here before, on a connection with a long delay.
  await browser.send("Network.setBypassServiceWorker", { bypass: false });
  await browser.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await browser.open(`${server.base}/`);
  await browser.until("the phone's copy to be ready", `return await caches.match("/offline")`);
  await new Promise((r) => setTimeout(r, 1500));
  await browser.send("Network.emulateNetworkConditions", { offline: false, latency: 300, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  const moves = [];
  for (const [label, path] of TABS) {
    // From the tap until the page's own content is on screen, not a placeholder.
    const ms = await browser.run(`
      const link = [...document.querySelectorAll("nav a")].find((a) => a.getClientRects().length && a.getAttribute("href") === ${JSON.stringify(path)});
      const began = performance.now();
      link.click();
      while (performance.now() - began < 8000) {
        await new Promise(requestAnimationFrame);
        if (location.pathname === ${JSON.stringify(path)} && !document.querySelector('[aria-label="Loading"]') && document.querySelector("main h1")) break;
      }
      return Math.round(performance.now() - began);`);
    moves.push({ tap: label, ms });
    await new Promise((r) => setTimeout(r, 1200));
  }
  console.table(moves);
} catch (err) {
  console.error(`FAIL  speed\n${err.message}\n${server.log().slice(-1500)}`);
  process.exitCode = 1;
} finally {
  server.stop();
  await browser.close();
}
process.exit();
