import path from "node:path";
import type { BaseSite } from "../lib/site.ts";
import { localDataDir } from "./connect.ts";
import { databaseUrl } from "./url.ts";

/** Runs an app's demo reset from the command line and prints the login. */
export async function runSeed<D>({ connect, seed, sites, password: local, email }: {
  connect: (url?: string, dir?: string) => Promise<{ db: D; close: () => Promise<void> }>;
  seed: (db: D, now: Date, password: string) => Promise<void>;
  sites: BaseSite[]; password: string; email: (siteId: string) => string;
}) {
  const url = databaseUrl();
  if (url) { try { process.loadEnvFile(".env"); } catch { /* The platform sets the values. */ } }
  // The well-known demo password is for this computer only.
  const password = url ? process.env.DEMO_ADMIN_PASSWORD : local;
  if (!password || password.length < 12) throw new Error("Set DEMO_ADMIN_PASSWORD (12 characters or more) in .env before seeding a hosted database");
  const { db, close } = await connect(url, path.join(localDataDir, "pglite"));
  await seed(db, new Date(), password);
  await close();
  console.log("Demo data restored. \n\nDemo admin login:");
  for (const s of sites.filter((x) => x.demo)) console.log(`  ${s.name}: ${email(s.id)}  /  ${url ? "the DEMO_ADMIN_PASSWORD you set" : local}`);
}
