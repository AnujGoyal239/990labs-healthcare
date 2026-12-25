import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

/**
 * Decides which database to open. Returns undefined for the local PGlite database.
 *
 * A DATABASE_URL set for the whole computer may belong to another project, so local
 * work ignores it and reads only this app's own .env file. A hosted app uses the
 * value from its hosting platform, and refuses to start without one.
 */
export function databaseUrl(env: Record<string, string | undefined> = process.env, file = path.join(/* turbopackIgnore: true */ process.cwd(), ".env")): string | undefined {
  if (env.APP_LOCAL_DB === "1") return undefined;
  if (env.NODE_ENV === "production") {
    if (!env.DATABASE_URL) throw new Error("Set DATABASE_URL, or use this app's start command to try the production build on this computer");
    return env.DATABASE_URL;
  }
  try {
    return parseEnv(fs.readFileSync(file, "utf8")).DATABASE_URL || undefined;
  } catch {
    return undefined;
  }
}
