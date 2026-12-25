import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { databaseUrl } from "../../src/db/url.ts";

const other = "postgres://another-project";

it("local work ignores a DATABASE_URL set for the whole computer", () => {
  expect(databaseUrl({ DATABASE_URL: other }, "/no/such/file")).toBeUndefined();
  expect(databaseUrl({ DATABASE_URL: other, NODE_ENV: "development" }, "/no/such/file")).toBeUndefined();
  expect(databaseUrl({ DATABASE_URL: other, NODE_ENV: "production", LW_LOCAL_DB: "1" })).toBeUndefined();
});
it("local work uses this app's own .env file", () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "lw-env-")), ".env");
  fs.writeFileSync(f, "DATABASE_URL=postgres://mine\n");
  expect(databaseUrl({ DATABASE_URL: other }, f)).toBe("postgres://mine");
  fs.writeFileSync(f, "DATABASE_URL=\n");
  expect(databaseUrl({ DATABASE_URL: other }, f)).toBeUndefined();
  fs.rmSync(path.dirname(f), { recursive: true });
});
it("a hosted app needs its own database", () => {
  expect(databaseUrl({ NODE_ENV: "production", DATABASE_URL: "postgres://hosted" })).toBe("postgres://hosted");
  expect(() => databaseUrl({ NODE_ENV: "production" })).toThrow();
});
