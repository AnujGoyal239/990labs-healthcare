import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

const freePort = () => new Promise<number>((ok) => {
  const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => ok(port)); });
});

/** A real, temporary PostgreSQL server. PGlite has one connection, so races need this. */
export async function startPostgres(): Promise<{ url: string; stop: () => Promise<void> }> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "core-pg-"));
  const port = await freePort();
  const pg = new EmbeddedPostgres({ databaseDir: path.join(dir, "data"), user: "postgres", password: "test", port, persistent: false, initdbFlags: ["--encoding=UTF8", "--locale=C"], onLog: () => {}, onError: () => {} });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("app");
  return {
    url: `postgres://postgres:test@127.0.0.1:${port}/app`,
    stop: async () => {
      await pg.stop();
      // Windows can hold the folder for a moment after the server stops. A leftover temporary folder is not a test failure.
      try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* The system clears its temporary files. */ }
    },
  };
}
