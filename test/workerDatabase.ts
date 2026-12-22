import { workerDb } from "./databases";

// Runs before setup.ts, which imports the Prisma client.
process.env.DATABASE_URL = `file:./${workerDb(process.env.VITEST_POOL_ID ?? 1)}`;
