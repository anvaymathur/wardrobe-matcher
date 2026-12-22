import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { createClient, type Client } from "@libsql/client";
import { describe, expect, it } from "vitest";
import { TEMPLATE_DB } from "./databases";

// Production is updated by scripts/migrate-turso.mjs, not by Prisma. Forgetting
// a statement there breaks the live site while everything passes locally, so
// this rebuilds a production-like database and compares it with the schema.

const connect = (file: string) => createClient({ url: `file:${file}` });

async function shape(db: Client) {
  const tables = await db.execute(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  const result: Record<string, unknown> = {};
  for (const { name } of tables.rows) {
    const columns = await db.execute(`PRAGMA table_info("${name}")`);
    const indexes = await db.execute(`PRAGMA index_list("${name}")`);
    result[String(name)] = {
      columns: columns.rows.map((c) => `${c.name} ${c.type}${c.notnull ? " required" : ""}`).sort(),
      indexes: indexes.rows.filter((i) => i.origin === "c").map((i) => `${i.name}${i.unique ? " unique" : ""}`).sort(),
    };
  }
  return result;
}

describe("live database script", () => {
  it("brings an older database up to the Prisma schema, and can run again safely", async () => {
    const file = "prisma/test-live.db"; // git-ignored; rebuilt on every run
    rmSync(file, { force: true });
    const live = connect(file);
    for (const entry of readdirSync("prisma/migrations").sort()) {
      if (entry.endsWith(".toml")) continue;
      await live.executeMultiple(readFileSync(`prisma/migrations/${entry}/migration.sql`, "utf8"));
    }
    await live.execute(`INSERT INTO "Item" ("id", "name", "category", "subtype") VALUES ('keep', 'Tee', 'TOP', 'tee')`);

    const run = () =>
      execFileSync(process.execPath, ["scripts/migrate-turso.mjs"], {
        env: { ...process.env, DATABASE_URL: `file:${file}`, MIGRATE_LOCAL_FILE: "1" },
      });
    run();
    run();

    expect(await shape(live)).toEqual(await shape(connect(TEMPLATE_DB)));
    expect((await live.execute(`SELECT name FROM "Item"`)).rows).toHaveLength(1);
  });
});
