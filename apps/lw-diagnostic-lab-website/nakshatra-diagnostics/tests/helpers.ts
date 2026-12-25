import { randomUUID } from "node:crypto";
import type { Db } from "../src/db/client.ts";
import type { BookingRequest } from "../src/lib/booking-schema.ts";
import { getAvailability } from "../src/server/slots.ts";
import { brand } from "../sites/index.ts";
import type { SiteConfig } from "../sites/types.ts";

/** A second, made-up lab in the same database, to prove that labs cannot see each other's bookings. */
export const other: SiteConfig = { ...brand, id: "other", name: "Other Test Lab", bookingPrefix: "OTH" };

export async function openSlot(db: Db, mode: "home" | "lab", site: SiteConfig = brand, nth = 0) {
  const days = await getAvailability(db, site, mode);
  return days.flatMap((d) => d.slots).filter((s) => s.state === "open")[nth]!.id;
}

export function homeRequest(slotId: string, extra: Record<string, unknown> = {}): BookingRequest {
  return {
    key: randomUUID(), mode: "home", items: [{ type: "test", id: "cbc" }, { type: "test", id: "fbs" }], slotId,
    name: "Test Patient", age: "40", mobile: "6000000099", consent: true, pin: brand.areas[1]!.pin, address: "1 Test Building, Test Road", ...extra,
  } as BookingRequest;
}
