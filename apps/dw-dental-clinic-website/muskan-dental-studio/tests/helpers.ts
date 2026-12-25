import { randomUUID } from "node:crypto";
import { brand } from "../sites/index.ts";
import type { Dentist, SiteConfig } from "../sites/types.ts";
import type { AppointmentRequest } from "../src/lib/request-schema.ts";

/** A second, made-up clinic in the same database, to prove that clinics cannot see each other's appointments. */
export const other: SiteConfig = { ...brand, id: "other", name: "Other Test Clinic", bookingPrefix: "OTH" };

/** The clinic's two dentists. A sees children and is away on Sundays. B places implants and is away on Tuesdays. */
export const [A, B] = brand.dentists as [Dentist, Dentist];

/** Monday 4 January 2027, 9 am in India. Fixed, so tests give the same answer on every day of the week. */
export const NOW = new Date("2027-01-04T09:00:00+05:30");
export const at = (day: string, time: string) => new Date(`${day}T${time}:00+05:30`).toISOString();
export const MON = "2027-01-04", TUE = "2027-01-05", WED = "2027-01-06", THU = "2027-01-07", SUN = "2027-01-10";

export const ask = (extra: Partial<AppointmentRequest> = {}): AppointmentRequest => ({
  key: randomUUID(), treatment: "cleaning", urgent: false, dentist: A.id, start: at(TUE, "11:00"),
  name: "Test Patient", mobile: "6000000099", visit: "new", age: "adult", guardian: "", note: "", consent: true, ...extra,
});
