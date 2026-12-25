import { describe, expect, it } from "vitest";
import { brand, sites } from "../../sites/index.ts";
import { catalogue, testIds } from "../../sites/catalogue.ts";
import { mobileField } from "@990labs/core/lib/fields";
import { bookingSchema, pinField } from "../../src/lib/booking-schema.ts";
import { buildTheme, contrast } from "@990labs/core/lib/theme";
import { indiaDay, indiaTime } from "@990labs/core/lib/time";
import { homeRequest } from "../helpers.ts";

it("accepts Indian mobile numbers with or without +91", () => {
  for (const v of ["9876543210", "+919876543210", "+91 98765 43210", "6000000000"]) expect(mobileField.safeParse(v).success).toBe(true);
  for (const v of ["5876543210", "987654321", "98765432101", "abc", ""]) expect(mobileField.safeParse(v).success).toBe(false);
});

it("checks PIN code, consent and home address", () => {
  expect(pinField.safeParse("011005").success).toBe(false);
  expect(bookingSchema.safeParse(homeRequest("x")).success).toBe(true);
  expect(bookingSchema.safeParse(homeRequest("x", { consent: false })).success).toBe(false);
  expect(bookingSchema.safeParse(homeRequest("x", { address: "" })).success).toBe(false);
  expect(bookingSchema.safeParse(homeRequest("x", { items: [] })).success).toBe(false);
});

it("uses the India calendar day", () => {
  expect(indiaDay(new Date("2026-12-26T19:00:00Z"))).toBe("2026-12-27");
  expect(indiaTime("2026-12-27", "00:30").toISOString()).toBe("2026-12-26T19:00:00.000Z");
});

describe("brand files", () => {
  it("are complete and do not clash", () => {
    expect(testIds).toHaveLength(20);
    expect(new Set(sites.map((s) => s.id)).size).toBe(sites.length);
    for (const s of sites) {
      expect(s.packages).toHaveLength(4);
      for (const p of s.packages) expect(p.price, `${s.id} ${p.name}`).toBeLessThan(p.tests.reduce((n, t) => n + s.prices[t], 0));
      const t = buildTheme(s.colours);
      expect(contrast(t.text, t.background)).toBeGreaterThanOrEqual(7);
      expect(contrast(t.muted, t.background)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("sugar finds the glucose tests", () => {
    expect(testIds.filter((id) => (catalogue[id].aliases as string[]).includes("sugar"))).toEqual(["fbs", "rbs", "hba1c", "gtt"]);
  });
});

it("lab visits stay inside each day's opening hours", async () => {
  const { slotsForDay } = await import("../../src/server/slots.ts");
  const { formatRange } = await import("@990labs/core/lib/time");
  expect(slotsForDay(brand, "lab", "2026-12-27").at(-1)!.end.toISOString()).toBe("2026-12-27T07:30:00.000Z"); // Sunday, 1 pm
  expect(slotsForDay(brand, "lab", "2026-12-28")).toHaveLength(10);
  expect(slotsForDay({ ...brand, hours: [null, ...brand.hours.slice(1)] as never }, "lab", "2026-12-27")).toEqual([]);
  expect(formatRange(indiaTime("2026-12-27", "06:30"), indiaTime("2026-12-27", "07:30"))).toBe("6:30 to 7:30 am");
  expect(formatRange(indiaTime("2026-12-27", "11:30"), indiaTime("2026-12-27", "12:30"))).toBe("11:30 am to 12:30 pm");
});
