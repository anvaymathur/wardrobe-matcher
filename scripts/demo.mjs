/**
 * Run the app with sample clothes and no Google sign-in: `npm run demo`, then
 * open http://localhost:3101, which signs you in and goes to the app.
 */
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { createServer } from "node:http";
import { COOKIE, prepareDemo } from "./demo-data.mjs";

const APP = 3100;
const DOOR = 3101;

// A leftover build cache can miss pages added while the server was off.
rmSync(".next/dev", { recursive: true, force: true });
const { env, token } = await prepareDemo("prisma/preview.db");

// Cookies ignore the port, so one set here signs you in to the app next door.
// It only listens on this computer.
createServer((req, res) => {
  res.writeHead(302, { "Set-Cookie": `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax`, Location: `http://localhost:${APP}${req.url}` });
  res.end();
}).listen(DOOR, "localhost", () => console.log(`\nSigned in as Demo: http://localhost:${DOOR}\n`));

spawn(`npx next dev --hostname localhost --port ${APP}`, { shell: true, env, stdio: "inherit" }).on("exit", (code) => process.exit(code ?? 0));
