import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";

/** Browser tests use their own database and port, so demo data is never touched. `ready` is an address that opens the database. */
export function browserTests(ready: string) {
  const port = String(Number(JSON.parse(fs.readFileSync("package.json", "utf8")).config.port) + 900);
  process.env.APP_E2E_DIR ??= fs.mkdtempSync(path.join(os.tmpdir(), "app-e2e-"));
  return defineConfig({
    testDir: "tests/e2e", workers: 3, fullyParallel: true, timeout: 30_000, reporter: "list",
    use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
    projects: [
      { name: "setup", testMatch: /login\.setup\.ts/ },
      { name: "phone", dependencies: ["setup"], use: { viewport: { width: 360, height: 740 }, hasTouch: true } },
      { name: "desktop", dependencies: ["setup"], use: { viewport: { width: 1280, height: 860 } } },
    ],
    webServer: { command: "node src/db/seed-cli.ts && npm run start:local", url: `http://localhost:${port}${ready}`, timeout: 60_000, reuseExistingServer: false, env: { APP_PORT: port, APP_DATA_DIR: process.env.APP_E2E_DIR! } },
  });
}
