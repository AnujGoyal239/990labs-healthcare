import fs from "node:fs";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema.ts";
import { syncCatalogue } from "./sync.ts";
import { databaseUrl } from "./url.ts";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export interface Connection { db: Db; close: () => Promise<void> }

const migrationsFolder = path.join(/* turbopackIgnore: true */ process.cwd(), "drizzle");
export const localDataDir = process.env.LW_DATA_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), ".data");

/** Opens hosted PostgreSQL when a URL is given, otherwise a local PGlite database. */
export async function connect(url?: string, pgliteDir?: string): Promise<Connection> {
  if (url) {
    const { default: pg } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new pg.Pool({ connectionString: url, max: 10 });
    const db = drizzle(pool, { schema });
    await migrate(db, { migrationsFolder });
    return { db: db as unknown as Db, close: () => pool.end() };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  if (pgliteDir) fs.mkdirSync(path.dirname(pgliteDir), { recursive: true });
  const client = await PGlite.create(pgliteDir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return { db: db as unknown as Db, close: () => client.close() };
}

const store = globalThis as unknown as { __lwDb?: Promise<Connection> };

/** The app's one database connection, opened on first use. */
export async function getDb(): Promise<Db> {
  store.__lwDb ??= (async () => {
    const c = await connect(databaseUrl(), path.join(localDataDir, "pglite"));
    await syncCatalogue(c.db);
    return c;
  })().catch((e) => {
    store.__lwDb = undefined;
    throw e;
  });
  return (await store.__lwDb).db;
}
