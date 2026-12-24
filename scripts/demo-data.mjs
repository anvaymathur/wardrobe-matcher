import { exec } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { createClient } from "@libsql/client";
import { encode } from "next-auth/jwt";
import sharp from "sharp";

export const COOKIE = "authjs.session-token";
export const WIDGET_TOKEN = "demo-widget-token-demo-widget-00";

const SHAPES = {
  TOP: "M130 90 60 130l26 62 34-14v150h160V178l34 14 26-62-70-40a50 40 0 0 1-140 0Z",
  BOTTOM: "M125 70h150l22 270h-72l-25-170-25 170h-72Z",
  OUTERWEAR: "M130 70 50 120l24 200 40-6V340h172V314l40 6 24-200-80-50-68 60Z",
  SHOES: "M60 170h70l40 50 130 30q40 10 40 50H60Z",
};
// [id, name, category, type, color name, photo color or null for no photo]
const ITEMS = [
  ["oxford", "Blue Oxford shirt", "TOP", "dress shirt", "light blue", "#9dbfe3"],
  ["tee", "White tee", "TOP", "t-shirt", "white", "#f4f4f0"],
  ["hoodie", "Heather gray hoodie with the zip", "TOP", "hoodie", "gray", null],
  ["sweater", "Forest sweater", "TOP", "sweater", "green", "#3f6b52"],
  ["jeans", "Raw denim jeans", "BOTTOM", "jeans", "indigo", "#2f4468"],
  ["chinos", "Stone chinos", "BOTTOM", "chinos", "stone", "#cbbd9f"],
  ["shorts", "Navy shorts", "BOTTOM", "shorts", "navy", null],
  ["bomber", "Olive bomber", "OUTERWEAR", "jacket", "olive", "#6d6f46"],
  ["coat", "Camel coat", "OUTERWEAR", "coat", "camel", "#bd8f5b"],
  ["sneakers", "White sneakers", "SHOES", "sneakers", "white", "#ececec"],
  ["boots", "Brown boots", "SHOES", "boots", "brown", "#7a4b2c"],
];
const PAIRS = [["oxford", "jeans", 1], ["oxford", "chinos", 1], ["tee", "jeans", 1], ["tee", "shorts", 2], ["bomber", "tee", 2], ["bomber", "jeans", 1], ["boots", "jeans", 1], ["boots", "oxford", 2], ["sneakers", "tee", 1], ["sneakers", "chinos", 3]];

/**
 * Build a throwaway database of sample clothes and a signed-in session for it.
 * The database file is rebuilt every time and the secret is made up on the spot,
 * so neither can touch real data or a real session.
 */
export async function prepareDemo(file) {
  const env = {
    ...process.env,
    DATABASE_URL: `file:./${file}`,
    TURSO_AUTH_TOKEN: "",
    AUTH_SECRET: randomBytes(32).toString("hex"),
    AUTH_GOOGLE_ID: "demo",
    AUTH_GOOGLE_SECRET: "demo",
    AUTH_TRUST_HOST: "true",
    // The stylist answers from scripts/fake-gemini.mjs, never a real account.
    GOOGLE_GENERATIVE_AI_API_KEY: "demo",
    GROQ_API_KEY: "",
    NODE_OPTIONS: `--import ${pathToFileURL("scripts/fake-gemini.mjs").href}`,
  };
  rmSync(file, { force: true });
  // Not execSync: a browser may be starting alongside, and would seem to hang.
  await promisify(exec)(`npx prisma db push --accept-data-loss --url "${env.DATABASE_URL}"`, { env });

  const db = createClient({ url: env.DATABASE_URL });
  const add = (table, row) =>
    db.execute({
      sql: `INSERT INTO "${table}" (${Object.keys(row).map((k) => `"${k}"`)}) VALUES (${Object.keys(row).map(() => "?")})`,
      args: Object.values(row),
    });

  mkdirSync("public/uploads", { recursive: true });
  await add("User", { id: "demo", email: "demo@example.test", name: "Demo" });
  await add("User", { id: "other", email: "other@example.test", name: "Other" });
  for (const [i, [id, name, category, subtype, color, fill]] of ITEMS.entries()) {
    const photo = `public/uploads/demo-${id}.jpg`;
    if (fill && !existsSync(photo)) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 400 400"><rect width="400" height="400" fill="#dcdfe4"/><path d="${SHAPES[category]}" fill="${fill}" stroke="#0003" stroke-width="3"/></svg>`;
      // In one step: another check may be reading it.
      const draft = `${photo}.${process.pid}`;
      await sharp(Buffer.from(svg)).jpeg().toFile(draft);
      renameSync(draft, photo);
    }
    await add("Item", {
      id, name, category, subtype, color, userId: "demo",
      imagePath: fill ? `/uploads/demo-${id}.jpg` : null,
      favorite: id === "oxford" ? 1 : 0,
      away: { sweater: "WASH", coat: "STORAGE" }[id] ?? null,
      createdAt: new Date(Date.now() - i * 60_000).toISOString(),
    });
  }
  for (const [x, y, tier] of PAIRS) {
    const [itemAId, itemBId] = [x, y].sort();
    await add("Pairing", { id: `${x}-${y}`, itemAId, itemBId, tier, userId: "demo" });
  }

  const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const group = async (table, child, key, id, row, itemIds) => {
    await add(table, { id, userId: "demo", ...row });
    for (const itemId of itemIds) await add(child, { id: `${id}-${itemId}`, [key]: id, itemId });
  };
  await group("Outfit", "OutfitItem", "outfitId", "o1", { name: "Office Friday", notes: "Roll the sleeves" }, ["oxford", "chinos", "boots"]);
  await group("Outfit", "OutfitItem", "outfitId", "o2", { name: "Weekend", notes: null }, ["tee", "jeans", "bomber", "sneakers"]);
  await group("Collection", "CollectionItem", "collectionId", "c1", { name: "Japan trip" }, ["tee", "jeans", "sneakers", "bomber"]);
  await group("PlannedDay", "PlannedDayItem", "plannedDayId", "p1", { date: day(0), note: "Dinner with Sam after work" }, ["oxford", "jeans", "boots"]);
  await group("PlannedDay", "PlannedDayItem", "plannedDayId", "p2", { date: day(1), note: null }, ["tee", "shorts"]);

  const message = (id, position, role, parts, metadata) =>
    add("ChatMessage", { id, threadId: "t1", position, role, data: JSON.stringify({ id, role, parts, metadata }) });
  await add("ChatThread", { id: "t1", title: "What goes with this?", userId: "demo", updatedAt: new Date().toISOString() });
  await message("m1", 0, "user", [{ type: "text", text: "What goes with this?" }], { taggedItemIds: ["oxford"] });
  const shown = ["jeans", "chinos"].map((id) => {
    const [, name, category, subtype] = ITEMS.find((i) => i[0] === id);
    return { id, name, category, subtype, imagePath: `/uploads/demo-${id}.jpg` };
  });
  await message("m2", 1, "assistant", [
    { type: "tool-showItems", toolCallId: "x", state: "output-available", input: { items: ["i5", "i6"] }, output: { caption: "Try these", items: shown } },
    { type: "text", text: "Both work, for different days:\n- **Raw denim** keeps it casual. Leave the shirt untucked.\n- **Stone chinos** are cleaner for the office." },
  ]);
  const tokenHash = createHash("sha256").update(WIDGET_TOKEN).digest("hex");
  await add("WidgetLink", { id: "w1", tokenHash, userId: "demo" });
  db.close();

  // `otherToken` is for someone else, who has nothing yet.
  const session = (uid, name) => encode({
    token: { email: `${uid}@example.test`, name, uid },
    secret: env.AUTH_SECRET,
    salt: COOKIE,
  });
  const [token, otherToken] = await Promise.all([session("demo", "Demo"), session("other", "Other")]);
  return { env, token, otherToken };
}
