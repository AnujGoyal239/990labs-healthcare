import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const port = String(Number(JSON.parse(fs.readFileSync("package.json", "utf8")).config.port) + 900);

// Browser tests use their own database and port, so demo data is never touched.
process.env.LW_E2E_DIR ??= fs.mkdtempSync(path.join(os.tmpdir(), "lw-e2e-"));

export default defineConfig({
  testDir: "tests/e2e", workers: 3, fullyParallel: true, timeout: 30_000, reporter: "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "setup", testMatch: /login\.setup\.ts/ },
    { name: "phone", dependencies: ["setup"], use: { viewport: { width: 360, height: 740 }, hasTouch: true } },
    { name: "desktop", dependencies: ["setup"], use: { viewport: { width: 1280, height: 860 } } },
  ],
  webServer: { command: "node src/db/seed-cli.ts && node scripts/start-local.mjs", url: `http://localhost:${port}/api/slots?mode=home`, timeout: 60_000, reuseExistingServer: false, env: { LW_PORT: port, LW_DATA_DIR: process.env.LW_E2E_DIR } },
});
