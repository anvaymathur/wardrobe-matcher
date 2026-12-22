import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import { MAX_WORKERS } from "./test/databases";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    globalSetup: ["./test/globalSetup.ts"],
    setupFiles: ["./test/workerDatabase.ts", "./test/setup.ts"],
    sequence: { setupFiles: "list" },
    pool: "forks",
    poolOptions: { forks: { minForks: 1, maxForks: MAX_WORKERS } },
  },
});
