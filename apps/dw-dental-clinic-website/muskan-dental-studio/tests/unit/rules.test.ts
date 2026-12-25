import { buildTheme, contrast } from "@990labs/core/lib/theme";
import { describe, expect, it } from "vitest";
import { brand } from "../../sites/index.ts";
import { groupIds, inGroup, treatmentIds, treatments } from "../../sites/treatments.ts";
import { fits, gridFor, overlaps, type WorkRow } from "../../src/lib/diary.ts";
import { accents } from "../../src/lib/look.ts";
import { requestSchema } from "../../src/lib/request-schema.ts";
import { canChange, statuses } from "../../src/lib/status.ts";
import { MON, SUN, ask, at } from "../helpers.ts";

const week: WorkRow[] = [{ weekday: 1, start: "10:00", end: "19:00", breaks: [{ start: "13:30", end: "14:30" }] }];
const span = (a: string, b: string, day = MON) => ({ start: new Date(at(day, a)), end: new Date(at(day, b)) });

describe("free times", () => {
  it("touching times do not overlap, shared minutes do", () => {
    expect(overlaps(span("10:00", "10:30"), span("10:30", "11:00"))).toBe(false);
    expect(overlaps(span("10:00", "10:31"), span("10:30", "11:00"))).toBe(true);
  });
  it("stays inside working hours, breaks and other appointments", () => {
    const ok = (a: string, b: string, busy = [] as ReturnType<typeof span>[], day = MON) => fits(week, busy, day, span(a, b, day));
    expect(ok("10:00", "10:30")).toBe(true);
    expect(ok("09:30", "10:00")).toBe(false);
    expect(ok("18:30", "19:15")).toBe(false);
    expect(ok("13:00", "13:30")).toBe(true);
    expect(ok("13:00", "13:45")).toBe(false); // Runs into the break.
    expect(ok("14:00", "14:30")).toBe(false);
    expect(ok("14:30", "15:00")).toBe(true);
    expect(ok("11:00", "11:30", [span("11:15", "11:45")])).toBe(false);
    expect(ok("11:00", "11:30", [], SUN)).toBe(false);
  });
  it("the last start time leaves room for the whole treatment", () => {
    const starts = gridFor(week, MON, 30, 45).map((d) => d.toISOString());
    expect(starts[0]).toBe(at(MON, "10:00"));
    expect(starts.at(-1)).toBe(at(MON, "18:00"));
    expect(gridFor(week, SUN, 30, 30)).toEqual([]);
  });
});

describe("request form", () => {
  const check = (x: object) => requestSchema.safeParse({ ...ask(), ...x });
  it("accepts +91 and refuses wrong mobile numbers", () => {
    const r = check({ mobile: "+91 98765 43210" });
    expect(r.success && r.data.mobile).toBe("9876543210");
    for (const mobile of ["5876543210", "98765", "98765432101", ""]) expect(check({ mobile }).success, mobile).toBe(false);
  });
  it("needs a guardian for a patient under 18", () => {
    expect(check({ age: "under18" }).success).toBe(false);
    expect(check({ age: "under18", guardian: " " }).success).toBe(false);
    expect(check({ age: "under18", guardian: "Test Parent" }).success).toBe(true);
  });
  it("needs consent, a known treatment and every required field", () => {
    expect(check({ consent: false }).success).toBe(false);
    expect(check({ treatment: "x-ray" }).success).toBe(false);
    for (const k of ["name", "mobile", "treatment", "start", "visit", "age"]) expect(check({ [k]: undefined }).success, k).toBe(false);
  });
});

it("status changes follow the agreed flow", () => {
  const all = statuses.flatMap((a) => statuses.filter((b) => canChange(a, b)).map((b) => `${a}>${b}`));
  expect(all.sort()).toEqual(["confirmed>cancelled", "confirmed>completed", "confirmed>no_show", "requested>cancelled", "requested>confirmed"]);
});

describe("content", () => {
  it("has 10 treatments, with one or more in each group", () => {
    expect(treatmentIds).toHaveLength(10);
    for (const g of groupIds) expect(inGroup(g).length, g).toBeGreaterThan(0);
  });
  it("makes no forbidden claims", () => {
    const text = JSON.stringify([treatments, brand]).toLowerCase();
    for (const w of ["painless", "best dentist", "guarantee", "100%", "testimonial", "rating"]) expect(text, w).not.toContain(w);
  });
  it("invents no qualifications or registration numbers", () => {
    for (const d of brand.dentists) expect([d.qualification, d.registration]).toEqual([null, null]);
  });
});

it("text stays readable on every colour, for any brand colour", () => {
  for (const c of ["#7a2244", "#0057b8", "#ffd400", "#111111", "#f5f5f5", "#00a878"]) {
    for (const extra of [{}, { gum: "#f4b8b0", mint: "#cfeae2" }, { gum: "#331111", mint: "#7f7f7f" }]) {
      const t = buildTheme({ brand: c });
      const a = accents({ brand: c, ...extra }, t);
      for (const bg of [a.gum, a.mint]) expect(contrast(t.text, bg), `${c} on ${bg}`).toBeGreaterThanOrEqual(7);
      expect(contrast(t.onBrand, t.brand)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(a.onDeep, a.deep), `${c} deep`).toBeGreaterThanOrEqual(7);
    }
  }
});
