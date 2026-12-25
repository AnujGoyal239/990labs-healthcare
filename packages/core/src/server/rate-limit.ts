import { lt, sql } from "drizzle-orm";
import { rateLimit } from "../db/auth-schema.ts";
import type { AnyDb } from "../db/connect.ts";
import { keyed } from "../lib/secrets.ts";

/** Counts attempts in a fixed window. The address is hashed, never stored as is. */
export async function allow(db: AnyDb, action: string, who: string, max: number, minutes: number, now = new Date()): Promise<boolean> {
  const key = `${action}:${keyed("rate", who)}`;
  const cutoff = new Date(now.getTime() - minutes * 60_000);
  const expired = sql`${rateLimit.windowStart} < ${cutoff.toISOString()}::timestamptz`;
  const [row] = await db
    .insert(rateLimit)
    .values({ key, windowStart: now, count: 1 })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
        windowStart: sql`case when ${expired} then ${now.toISOString()}::timestamptz else ${rateLimit.windowStart} end`,
      },
    })
    .returning({ count: rateLimit.count });
  if (Math.random() < 0.02) await db.delete(rateLimit).where(lt(rateLimit.windowStart, new Date(now.getTime() - 86_400_000)));
  return (row?.count ?? 1) <= max;
}
