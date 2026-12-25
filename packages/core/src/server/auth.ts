import { randomUUID } from "node:crypto";
import { and, asc, eq, gt, lt, ne } from "drizzle-orm";
import { adminSession, adminUser } from "../db/auth-schema.ts";
import type { AnyDb } from "../db/connect.ts";
import { checkPassword, hashPassword, randomToken, sha256 } from "../lib/secrets.ts";

export const SESSION_HOURS = 12;
export interface Admin { id: string; email: string; siteId: string }

let dummy: Promise<string> | undefined;

/** Unknown emails take as long as wrong passwords, so nobody can test which emails exist. */
export async function login(db: AnyDb, siteId: string, email: string, password: string, now = new Date()): Promise<string | null> {
  const [user] = await db.select().from(adminUser).where(and(eq(adminUser.siteId, siteId), eq(adminUser.email, email.trim().toLowerCase())));
  dummy ??= hashPassword("no such user");
  const ok = await checkPassword(password, user?.passwordHash ?? (await dummy));
  if (!user || !ok) return null;
  const token = randomToken();
  await db.delete(adminSession).where(lt(adminSession.expiresAt, now));
  await db.insert(adminSession).values({ tokenHash: sha256(token), siteId, adminId: user.id, expiresAt: new Date(now.getTime() + SESSION_HOURS * 3_600_000) });
  return token;
}

export async function adminFromToken(db: AnyDb, siteId: string, token: string | undefined, now = new Date()): Promise<Admin | null> {
  if (!token) return null;
  const [row] = await db
    .select({ id: adminUser.id, email: adminUser.email, siteId: adminUser.siteId })
    .from(adminSession)
    .innerJoin(adminUser, eq(adminUser.id, adminSession.adminId))
    .where(and(eq(adminSession.tokenHash, sha256(token)), eq(adminSession.siteId, siteId), eq(adminUser.siteId, siteId), gt(adminSession.expiresAt, now)));
  return row ?? null;
}

export const logout = (db: AnyDb, token: string) => db.delete(adminSession).where(eq(adminSession.tokenHash, sha256(token)));

export const listStaff = (db: AnyDb, siteId: string) => db.select({ id: adminUser.id, email: adminUser.email }).from(adminUser).where(eq(adminUser.siteId, siteId)).orderBy(asc(adminUser.email));

export async function addStaff(db: AnyDb, siteId: string, email: string, password: string): Promise<boolean> {
  const made = await db.insert(adminUser).values({ id: randomUUID(), siteId, email, passwordHash: await hashPassword(password) }).onConflictDoNothing().returning({ id: adminUser.id });
  return made.length === 1;
}

/** Nobody can remove themselves, so a business always keeps at least one login. The person is logged out at once. */
export async function removeStaff(db: AnyDb, admin: Admin, id: string): Promise<boolean> {
  if (id === admin.id) return false;
  return db.transaction(async (tx) => {
    // Locked in a fixed order, so two people cannot remove each other at the same moment.
    const all = await tx.select({ id: adminUser.id }).from(adminUser).where(eq(adminUser.siteId, admin.siteId)).orderBy(asc(adminUser.id)).for("update");
    if (!all.some((a) => a.id === admin.id) || !all.some((a) => a.id === id)) return false;
    await tx.delete(adminUser).where(and(eq(adminUser.id, id), eq(adminUser.siteId, admin.siteId)));
    return true;
  });
}

/** Changing a password logs out every other device that used the old one. */
export async function changePassword(db: AnyDb, admin: Admin, current: string, next: string, token: string): Promise<boolean> {
  const mine = and(eq(adminUser.id, admin.id), eq(adminUser.siteId, admin.siteId));
  const [me] = await db.select().from(adminUser).where(mine);
  if (!me || !(await checkPassword(current, me.passwordHash))) return false;
  const passwordHash = await hashPassword(next);
  await db.transaction(async (tx) => {
    await tx.update(adminUser).set({ passwordHash }).where(mine);
    await tx.delete(adminSession).where(and(eq(adminSession.adminId, admin.id), ne(adminSession.tokenHash, sha256(token))));
  });
  return true;
}
