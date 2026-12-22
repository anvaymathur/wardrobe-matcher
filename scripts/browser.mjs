import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { kill, wait } from "./built-app.mjs";

const CHROME = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((p) => p && existsSync(p));

/** Open a phone-sized page in the Chrome (or Edge) already on this computer, in
 * a throwaway profile, and return ways to drive it. Null if there isn't one. */
export async function openBrowser() {
  if (!CHROME) return null;
  const profile = mkdtempSync(path.join(tmpdir(), "wardrobe-browser-"));
  const child = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--disable-extensions", ...(process.env.CI ? ["--no-sandbox"] : []), "about:blank"]);
  const socketUrl = await new Promise((resolve, reject) => {
    let log = "";
    child.stderr.on("data", (d) => {
      log += d;
      const found = log.match(/ws:\/\/\S+/);
      if (found) resolve(found[0]);
    });
    setTimeout(() => reject(new Error(`The browser didn't start: ${log}`)), 15_000).unref();
  });

  const socket = new WebSocket(socketUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error("Couldn't connect to the browser"));
  });
  const waiting = new Map();
  const listeners = [];
  let lastId = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { resolve, reject } = waiting.get(message.id) ?? {};
      waiting.delete(message.id);
      if (message.error) reject?.(new Error(message.error.message));
      else resolve?.(message.result);
    } else for (const [method, run] of listeners) if (method === message.method) run(message.params);
  };
  const raw = (method, params, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++lastId;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  const { targetInfos } = await raw("Target.getTargets");
  const { sessionId } = await raw("Target.attachToTarget", { targetId: targetInfos.find((t) => t.type === "page").targetId, flatten: true });
  const send = (method, params = {}) => raw(method, params, sessionId);
  await Promise.all([send("Page.enable"), send("Runtime.enable"), send("Network.enable"), send("DOM.enable")]);
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  /** Run code in the page and return its (awaited) result. */
  const run = async (code) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  /** Wait until `code` returns something true. Pages may be changing under it. */
  const until = async (what, code, timeout = 12_000) => {
    const end = Date.now() + timeout;
    for (;;) {
      if (await run(`return Boolean(await (async () => { ${code} })())`).catch(() => false)) return;
      if (Date.now() > end) throw new Error(`Never happened: ${what}\nAt ${await run("return location.href").catch(() => "?")}, showing:\n${await run("return document.body.innerText.slice(0, 600)").catch(() => "?")}`);
      await wait(50);
    }
  };
  // What someone would look for: visible words, or a label read aloud.
  const FIND = `const find = (text) => [...document.querySelectorAll("button, a, [role=button], label, summary")].find((e) => e.getClientRects().length && !e.closest("[inert]") && (e.getAttribute("aria-label") === text || e.innerText?.trim() === text || e.innerText?.trim().startsWith(text + "\\n")));`;

  return {
    send,
    run,
    until,
    on: (method, listener) => listeners.push([method, listener]),
    sees: (text) => until(`"${text}" on the page`, `return document.body.innerText.includes(${JSON.stringify(text)})`),
    tap: async (text) => {
      await until(`something to tap called "${text}"`, `${FIND} const e = find(${JSON.stringify(text)}); return e && !e.disabled`);
      await run(`${FIND} find(${JSON.stringify(text)}).click()`);
    },
    type: async (placeholder, text) => {
      await until(`a field for "${placeholder}"`, `return document.querySelector('[placeholder="${placeholder}"]')`);
      await run(`document.querySelector('[placeholder="${placeholder}"]').focus()`);
      await send("Input.insertText", { text });
    },
    open: async (url) => {
      await send("Page.navigate", { url });
      await until(`${url} to load`, `return document.readyState === "complete" && location.href.startsWith(${JSON.stringify(url.split("?")[0])})`);
    },
    screenshot: async () => Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"),
    close: async () => {
      // Let it finish writing, or Windows won't let its folder go.
      const gone = new Promise((resolve) => child.once("exit", resolve));
      void raw("Browser.close").catch(() => {});
      await Promise.race([gone, wait(5000).then(() => kill(child))]);
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
      } catch {
        // Only a temporary folder; the system clears it in time.
      }
    },
  };
}
