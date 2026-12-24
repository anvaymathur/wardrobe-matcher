/**
 * Put committed work live: `npm run ship`.
 *
 * Runs types, lint and tests alongside a production build that is then opened
 * page by page, and used in a browser with the server off. If everything passes it pushes main, waits for Vercel, and
 * checks the live site. Stops at the first problem, before anything is pushed.
 */
import { execSync, spawn } from "node:child_process";

const LIVE = "https://my-wardrobe-matcher.vercel.app";
const git = (args) => execSync(`git ${args}`, { encoding: "utf8" }).trim();
const stop = (message) => {
  console.error(`\nNot shipped: ${message}`);
  process.exit(1);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

if (git("status --porcelain")) stop("commit or stash your changes first.");
if (git("branch --show-current") !== "main") stop("switch to main and merge your branch first.");
git("fetch -q origin main");
if (Number(git("rev-list --count HEAD..origin/main"))) stop("origin/main has commits you don't have. Pull first.");
if (!Number(git("rev-list --count origin/main..HEAD"))) stop("there's nothing new to push.");

const run = (name, command) =>
  new Promise((resolve) => {
    let output = "";
    const child = spawn(command, { shell: true });
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("close", (code) => {
      console.log(code === 0 ? output.match(/^PASS.*$/gm)?.join("\n") || `PASS  ${name}` : `FAIL  ${name}\n${output}`);
      resolve(code === 0);
    });
  });

const results = await Promise.all([
  run("check", "node scripts/check.mjs"),
  run("build", "npx next build").then(
    async (ok) => ok && (await Promise.all([run("smoke", "node scripts/smoke.mjs"), run("offline", "node scripts/offline.mjs")])).every(Boolean),
  ),
]);
if (results.includes(false)) stop("fix the failures above.");

const sha = git("rev-parse HEAD");
git("push -q origin main");
console.log(`Pushed ${sha.slice(0, 7)}. Waiting for Vercel…`);

const repo = git("remote get-url origin").match(/github\.com[:/](.+?)(?:\.git)?$/)[1];
let state = "pending";
let started = false; // GitHub says "pending" even when Vercel hasn't said anything
for (let i = 0; i < 40 && state === "pending"; i++) {
  await wait(6000);
  const status = JSON.parse(execSync(`gh api repos/${repo}/commits/${sha}/status`, { encoding: "utf8" }));
  state = status.state;
  started = status.total_count > 0;
}
if (!started) {
  console.error("\nPushed, but Vercel hasn't started a deploy. The previous version is still live. Check that the project is still connected to GitHub, under Settings, Git in Vercel.");
  process.exit(1);
}
if (state !== "success") {
  console.error(`\nPushed, but the Vercel deploy is "${state}". The previous version is still live. See the deploy log in Vercel.`);
  process.exit(1);
}

const signin = await fetch(`${LIVE}/signin`);
const closet = await fetch(`${LIVE}/`, { redirect: "manual" });
const chat = await fetch(`${LIVE}/api/chat`, { method: "POST", body: "{}" });
const worker = await fetch(`${LIVE}/sw.js`);
const live = signin.ok && worker.ok && worker.headers.get("content-type")?.includes("javascript") && closet.headers.get("location")?.includes("/signin") && chat.status === 401;
console.log(live ? `Live and working: ${LIVE}` : `Deployed, but the live check failed: ${signin.status} / ${closet.status} / ${chat.status}`);
process.exit(live ? 0 : 1);
