/**
 * Open every page of the production build with sample data: `npm run smoke`
 * (after `next build`). Catches pages that compile but break when opened.
 */
import { spawn, spawnSync } from "node:child_process";
import { COOKIE, prepareDemo, WIDGET_TOKEN } from "./demo-data.mjs";

const PORT = 3200;
const BASE = `http://localhost:${PORT}`;

// [path, text that must be on the page]
const PAGES = [
  ["/", "Blue Oxford shirt"],
  ["/items/new", "Add a photo"],
  ["/items/import", "Choose photos"],
  ["/items/oxford", "Goes with"],
  ["/items/oxford/edit", "Save changes"],
  ["/outfits", "Office Friday"],
  ["/outfits/new", "Save outfit"],
  ["/outfits/o1", "Roll the sleeves"],
  ["/outfits/o1/edit", "Save"],
  ["/collections/new", "New collection"],
  ["/collections/c1/edit", "Japan trip"],
  ["/collections/c1/pack", "Tick things off"],
  ["/week", "This week"],
  [`/week/${new Date().toISOString().slice(0, 10)}`, "Save plan"],
  ["/assistant", "What goes with this?"],
  ["/assistant/new", "New chat"],
  ["/assistant/t1", "Raw denim"],
  ["/insights", "Worn the most"],
  ["/settings", "Sign out"],
  ["/settings/widget", "Make a new link"],
];

const { env, token } = await prepareDemo("prisma/preview-smoke.db");
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "localhost", "--port", String(PORT)], { env });
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));

const failures = [];
const expect = (ok, message) => ok || failures.push(message);
const get = (path, init) => fetch(BASE + path, { redirect: "manual", ...init });
const signedIn = { headers: { cookie: `${COOKIE}=${token}` } };

try {
  for (let i = 0; ; i++) {
    if (await get("/signin").then((r) => r.ok, () => false)) break;
    if (i === 60) throw new Error("the server didn't start");
    await new Promise((r) => setTimeout(r, 250));
  }
  await Promise.all(
    PAGES.map(async ([path, text]) => {
      const res = await get(path, signedIn);
      const html = await res.text();
      expect(res.status === 200, `${path} returned ${res.status}`);
      expect(html.includes(text), `${path} doesn't show "${text}"`);
      const out = await get(path);
      expect(out.headers.get("location")?.includes("/signin"), `${path} is open to signed-out visitors`);
    }),
  );
  expect((await get("/api/chat", { method: "POST", body: "{}" })).status === 401, "/api/chat is open to signed-out visitors");
  expect((await get(`/api/widget/${"x".repeat(32)}`)).status === 404, "a made-up widget link works");
  expect((await get("/api/export")).status === 401, "/api/export is open to signed-out visitors");
  expect((await (await get("/api/export", signedIn)).json()).items.length > 5, "the data download is missing items");
  const widget = await get(`/api/widget/${WIDGET_TOKEN}?size=small`);
  expect(widget.ok && widget.headers.get("content-type") === "image/png", `the widget picture returned ${widget.status}`);
  if (widget.ok) await widget.arrayBuffer();
  const picture = await get("/api/outfits/o1/picture", signedIn);
  expect(picture.ok && picture.headers.get("content-type") === "image/png", `the outfit picture returned ${picture.status}`);
  if (picture.ok) await picture.arrayBuffer();
  const calendar = await get(`/api/widget/${WIDGET_TOKEN}/outfits.ics`);
  expect((await calendar.text()).includes("Blue Oxford shirt"), "the calendar feed is missing today's outfit");
  const message = { id: "smoke", role: "user", parts: [{ type: "text", text: "Find me a hoodie to buy" }], metadata: { taggedItemIds: ["oxford"] } };
  const chat = await get("/api/chat", { method: "POST", headers: signedIn.headers, body: JSON.stringify({ id: "t1", message }) });
  const reply = await chat.text();
  expect(chat.ok && reply.includes("google.com/search") && reply.includes("demo answer"), `the stylist chat is broken (${chat.status}): ${reply.slice(0, 300)}`);

  // Streamed pages always start with a 200, so look at what it says.
  expect((await (await get("/items/nope", signedIn)).text()).includes("Nothing here"), "a missing item doesn't say so");
} catch (err) {
  failures.push(err.message);
} finally {
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"]);
  else server.kill();
}

if (failures.length) {
  console.error(`FAIL  smoke\n${failures.join("\n")}\n\nServer log:\n${log.slice(-3000)}`);
  process.exit(1);
}
console.log(`PASS  smoke (${PAGES.length} pages, signed in and signed out)`);
process.exit(0);
