import { execSync } from "node:child_process";
import { copyFileSync, rmSync } from "node:fs";
import { MAX_WORKERS, TEMPLATE_DB, workerDb } from "./databases";

// Build one SQLite database with the current schema, then give every worker its
// own copy so test files can run side by side without sharing data.
export default function setup() {
  rmSync(TEMPLATE_DB, { force: true });
  execSync(`npx prisma db push --accept-data-loss --url "file:./${TEMPLATE_DB}"`, {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: `file:./${TEMPLATE_DB}` },
  });
  const files = Array.from({ length: MAX_WORKERS }, (_, i) => workerDb(i + 1));
  for (const file of files) copyFileSync(TEMPLATE_DB, file);
  return () => files.forEach((file) => rmSync(file, { force: true }));
}
