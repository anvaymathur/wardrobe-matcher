/** Type-check, lint and test at the same time: `npm run check`. */
import { spawn } from "node:child_process";

const jobs = {
  types: "npx tsc --noEmit",
  lint: "npx eslint --max-warnings 0 --cache --cache-location node_modules/.cache/eslint/",
  tests: "npx vitest run",
};

const run = ([name, command]) =>
  new Promise((resolve) => {
    let output = "";
    const child = spawn(command, { shell: true });
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("close", (code) => resolve({ name, code, output }));
  });

const results = await Promise.all(Object.entries(jobs).map(run));
for (const { name, code, output } of results) {
  const summary = name === "tests" ? output.trim().split("\n").slice(-6).join("\n") : "";
  console.log(`${code === 0 ? "PASS" : "FAIL"}  ${name}\n${code === 0 ? summary : output}`);
}
process.exit(results.some((r) => r.code !== 0) ? 1 : 0);
