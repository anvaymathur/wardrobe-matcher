import { spawn, spawnSync } from "node:child_process";

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Kill a program and everything it started. */
export function kill(child) {
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"]);
  else child.kill("SIGKILL");
}

/** Run the last `next build` on a port, and wait for it to answer. */
export async function startBuilt(port, env) {
  const base = `http://localhost:${port}`;
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "localhost", "--port", String(port)], { env });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  const server = { base, log: () => log, stop: () => kill(child) };
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${base}/signin`).then((r) => r.ok, () => false)) return server;
    await wait(250);
  }
  server.stop();
  throw new Error(`The server didn't start:\n${log.slice(-2000)}`);
}
