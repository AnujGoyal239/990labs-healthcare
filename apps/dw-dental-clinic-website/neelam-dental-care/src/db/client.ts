import path from "node:path";
import { connectTo, localDataDir, once, type ConnectionOf, type DbOf } from "@990labs/core/db/connect";
import { databaseUrl } from "@990labs/core/db/url";
import * as schema from "./schema.ts";
import { syncClinic } from "./sync.ts";

export type Db = DbOf<typeof schema>;
export type Connection = ConnectionOf<typeof schema>;

export const connect = (url?: string, pgliteDir?: string) => connectTo(schema, url, pgliteDir);

const open = once("__dwDb", async () => {
  const c = await connect(databaseUrl(), path.join(localDataDir, "pglite"));
  await syncClinic(c.db);
  return c;
});

/** The app's one database connection, opened on first use. */
export const getDb = async (): Promise<Db> => (await open()).db;
