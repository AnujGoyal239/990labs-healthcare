import path from "node:path";
import { connect, localDataDir } from "./client.ts";
import { DEMO_PASSWORD, demoEmail, seed } from "./seed.ts";
import { databaseUrl } from "./url.ts";
import { sites } from "../../sites/index.ts";

const url = databaseUrl();
if (url) { try { process.loadEnvFile(".env"); } catch { /* The platform sets the values. */ } }
// The well-known demo password is for this computer only.
const password = url ? process.env.DEMO_ADMIN_PASSWORD : DEMO_PASSWORD;
if (!password || password.length < 12) throw new Error("Set DEMO_ADMIN_PASSWORD (12 characters or more) in .env before seeding a hosted database");
const { db, close } = await connect(url, path.join(localDataDir, "pglite"));
await seed(db, new Date(), password);
await close();

console.log("Demo data restored. \n\nDemo admin login:");
for (const s of sites.filter((x) => x.demo)) console.log(`  ${s.name}: ${demoEmail(s.id)}  /  ${url ? "the DEMO_ADMIN_PASSWORD you set" : DEMO_PASSWORD}`);
