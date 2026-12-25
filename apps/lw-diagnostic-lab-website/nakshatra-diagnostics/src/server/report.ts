import { timingSafeEqual } from "node:crypto";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import type { SiteConfig } from "../../sites/types.ts";
import { DEMO_REPORT_CODE, WATERMARK, demoReportId } from "../lib/demo-report.ts";
import { keyed, sha256 } from "@990labs/core/lib/secrets";
import { hexToRgb } from "@990labs/core/lib/theme";

const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));

/** Both parts are always checked, so the answer never shows which one was wrong. */
export function reportDetailsMatch(site: SiteConfig, id: string, code: string): boolean {
  const okId = same(id.trim().toUpperCase(), demoReportId(site.bookingPrefix));
  const okCode = same(code.trim().toUpperCase(), DEMO_REPORT_CODE);
  return site.demo && okId && okCode;
}

export function reportLink(siteId: string, now = Date.now()): string {
  const until = String(now + 10 * 60_000);
  return `/api/reports/file?until=${until}&key=${keyed("report", `${siteId}\n${until}`)}`;
}

export function reportLinkValid(siteId: string, until: string, key: string, now = Date.now()): boolean {
  return /^\d{13}$/.test(until) && Number(until) > now && same(key, keyed("report", `${siteId}\n${until}`));
}

/** Made-up values. The ranges are examples only. */
const results: [string, [string, string, string, string][]][] = [
  ["Complete blood count", [["Haemoglobin", "14.1", "g/dL", "13.0 - 17.0"], ["Red cell count", "4.9", "million/uL", "4.5 - 5.5"], ["White cell count", "7,200", "/uL", "4,000 - 10,000"], ["Platelet count", "2.6", "lakh/uL", "1.5 - 4.1"], ["Haematocrit", "43", "%", "40 - 50"]]],
  ["Fasting blood sugar", [["Fasting plasma glucose", "92", "mg/dL", "70 - 99"]]],
  ["Urine routine", [["pH", "6.0", "", "4.5 - 8.0"], ["Protein", "Not found", "", "Not found"], ["Glucose", "Not found", "", "Not found"]]],
];

export async function sampleReport(site: SiteConfig): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${WATERMARK}: ${site.name}`);
  pdf.setLanguage("en-IN");
  const [font, bold] = [await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold)];
  const page = pdf.addPage([595, 842]);
  const [r, g, b] = hexToRgb(site.colours.brand).map((c) => c / 255) as [number, number, number];
  const ink = rgb(0.1, 0.12, 0.12);
  const text = (t: string, x: number, y: number, size = 11, f = font) => page.drawText(t, { x, y, size, font: f, color: ink });

  page.drawRectangle({ x: 0, y: 826, width: 595, height: 16, color: rgb(r, g, b) });
  text(site.name, 48, 780, 24, bold);
  text(site.address.join(", "), 48, 762, 10);
  text(WATERMARK, 48, 736, 12, bold);
  page.drawLine({ start: { x: 48, y: 726 }, end: { x: 547, y: 726 }, thickness: 1, color: ink });
  text("Patient: Demo Imran Khan (made up)", 48, 706);
  text("Age: 35 years", 48, 690);
  text(`Booking ID: ${demoReportId(site.bookingPrefix)}`, 330, 706);
  text("Test date: example only", 330, 690);

  let y = 652;
  const cols = [48, 250, 340, 440] as const;
  ["Test", "Result", "Unit", "Example range"].forEach((h, i) => text(h, cols[i]!, y, 11, bold));
  for (const [group, rows] of results) {
    y -= 30;
    text(group, 48, y, 13, bold);
    for (const row of rows) {
      y -= 21;
      row.forEach((c, i) => text(c, cols[i]!, y));
      page.drawLine({ start: { x: 48, y: y - 6 }, end: { x: 547, y: y - 6 }, thickness: 0.5, color: rgb(0.8, 0.82, 0.82) });
    }
  }
  text("All names, values and ranges on this page are made up. Do not use them for any health decision.", 48, 84, 10);
  text("Demo prepared by 990labs", 48, 66, 10);

  for (const at of [130, 390, 640]) page.drawText(WATERMARK, { x: 62, y: at - 60, size: 27, font: bold, color: rgb(0.7, 0.15, 0.12), opacity: 0.22, rotate: degrees(24) });
  return pdf.save();
}
