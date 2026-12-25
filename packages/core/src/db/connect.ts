import fs from "node:fs";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

export type DbOf<S extends Record<string, unknown>> = PgDatabase<PgQueryResultHKT, S>;
/** Any app's database. Shared code only touches the tables in auth-schema. */
export type AnyDb = PgDatabase<PgQueryResultHKT, any>;
export interface ConnectionOf<S extends Record<string, unknown>> { db: DbOf<S>; close: () => Promise<void> }

const migrationsFolder = path.join(/* turbopackIgnore: true */ process.cwd(), "drizzle");
export const localDataDir = process.env.APP_DATA_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), ".data");

/** Opens hosted PostgreSQL when a URL is given, otherwise a local PGlite database. */
export async function connectTo<S extends Record<string, unknown>>(schema: S, url?: string, pgliteDir?: string): Promise<ConnectionOf<S>> {
  if (url) {
    const { default: pg } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new pg.Pool({ connectionString: url, max: 10 });
    const db = drizzle(pool, { schema });
    await migrate(db, { migrationsFolder });
    return { db: db as unknown as DbOf<S>, close: () => pool.end() };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  if (pgliteDir) fs.mkdirSync(path.dirname(pgliteDir), { recursive: true });
  const client = await PGlite.create(pgliteDir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return { db: db as unknown as DbOf<S>, close: () => client.close() };
}

/** Keeps one connection for the whole app, opened on first use, even when code reloads in development. */
export function once<T>(name: string, open: () => Promise<T>): () => Promise<T> {
  const store = globalThis as unknown as Record<string, Promise<T> | undefined>;
  return () => (store[name] ??= open().catch((e) => { store[name] = undefined; throw e; }));
}
