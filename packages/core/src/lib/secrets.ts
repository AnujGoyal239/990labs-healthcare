import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { databaseUrl } from "../db/url.ts";

let cached: string | undefined;

/** APP_SECRET is required with a hosted database. Local work gets its own random one. */
function appSecret(): string {
  if (cached) return cached;
  const env = process.env.APP_SECRET;
  if (env) {
    if (env.length < 32) throw new Error("APP_SECRET must have at least 32 characters");
    return (cached = env);
  }
  if (databaseUrl()) throw new Error("Set APP_SECRET when you use DATABASE_URL");
  const file = path.join(/* turbopackIgnore: true */ process.cwd(), ".data", "secret");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try {
    fs.writeFileSync(file, randomBytes(32).toString("hex"), { flag: "wx", mode: 0o600 });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
  }
  return (cached = fs.readFileSync(file, "utf8"));
}

export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export const keyed = (purpose: string, v: string) => createHmac("sha256", appSecret()).update(`${purpose}\n${v}`).digest("base64url");
export const randomToken = () => randomBytes(32).toString("base64url");

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) =>
    scrypt(password.normalize("NFKC"), salt, 64, { N: 32768, r: 8, p: 3, maxmem: 128 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))),
  );

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("base64")}:${(await derive(password, salt)).toString("base64")}`;
}

export async function checkPassword(password: string, stored: string): Promise<boolean> {
  const [kind, salt, hash] = stored.split(":");
  if (kind !== "scrypt" || !salt || !hash) return false;
  return timingSafeEqual(await derive(password, Buffer.from(salt, "base64")), Buffer.from(hash, "base64"));
}
