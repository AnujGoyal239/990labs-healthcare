import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { include: ["tests/{unit,db}/**/*.test.ts"], hookTimeout: 60_000, testTimeout: 30_000, env: { APP_SECRET: "test-secret-that-is-long-enough-1234567890" } },
});
