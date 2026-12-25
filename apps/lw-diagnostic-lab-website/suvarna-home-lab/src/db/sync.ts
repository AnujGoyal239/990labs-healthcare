import { and, eq, notInArray } from "drizzle-orm";
import { sites } from "../../sites/index.ts";
import { catalogue, testIds } from "../../sites/catalogue.ts";
import type { Db } from "./client.ts";
import { site, test, testPackage } from "./schema.ts";

export const paise = (rupees: number) => Math.round(rupees * 100);

/** Copies names, prices and packages from the config files. Bookings are never changed. */
export async function syncCatalogue(db: Db, list = sites) {
  await db.transaction(async (tx) => {
    for (const s of list) {
      const row = { name: s.name, config: s, demo: s.demo };
      await tx.insert(site).values({ id: s.id, ...row }).onConflictDoUpdate({ target: site.id, set: row });
      for (const id of testIds) {
        const t = catalogue[id];
        const v = {
          name: t.name, aliases: t.aliases, category: t.category, price: paise(s.prices[id]), sample: t.sample,
          tube: t.tube, preparation: t.preparation, reportTime: t.reportTime, homeAllowed: t.homeAllowed,
        };
        await tx.insert(test).values({ siteId: s.id, id, ...v }).onConflictDoUpdate({ target: [test.siteId, test.id], set: v });
      }
      for (const p of s.packages) {
        const v = { name: p.name, testIds: p.tests, price: paise(p.price) };
        await tx.insert(testPackage).values({ siteId: s.id, id: p.id, ...v }).onConflictDoUpdate({ target: [testPackage.siteId, testPackage.id], set: v });
      }
      await tx.delete(test).where(and(eq(test.siteId, s.id), notInArray(test.id, testIds)));
      await tx.delete(testPackage).where(and(eq(testPackage.siteId, s.id), notInArray(testPackage.id, ["", ...s.packages.map((p) => p.id)])));
    }
  });
}
