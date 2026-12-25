import { expect, test } from "@playwright/test";
import { brand as s } from "../../sites/index";
import { rupees } from "@990labs/core/lib/money";
import { accessible } from "./helpers";

const pages = ["/", "/tests", "/tests/fbs", "/packages", "/book", "/reports", "/about", "/contact", "/privacy", "/terms", "/admin/login"];

test(`the config brands every page`, async ({ page }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    for (const path of pages) {
      const r = await page.goto(path);
      expect(r!.status(), path).toBe(200);
      expect(r!.headers()["x-robots-tag"], path).toContain("noindex");
      const text = await page.locator("body").innerText();
      expect(text.replace(/\s+/g, " "), path).toContain(s.name);
      expect(text, path).toContain("Demo prepared by 990labs");
      expect(await page.title(), path).toContain(s.name);
      expect(await page.evaluate(() => document.documentElement.style.getPropertyValue("--brand")), path).toBe(s.colours.brand);
      await accessible(page, path);
    }
    expect(errors).toEqual([]);
  });

test("search sugar, open the test, see price and preparation, start booking", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Find a test").fill("sugar");
  await page.getByRole("link", { name: "Fasting blood sugar" }).click();
  await expect(page.getByRole("heading", { name: "Fasting blood sugar", level: 1 })).toBeVisible();
  await expect(page.getByText("Do not eat for 8 to 10 hours")).toBeVisible();
  await expect(page.getByText(rupees(s.prices.fbs * 100), { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Book this test" }).filter({ visible: true }).click();
  await expect(page.getByRole("heading", { name: "Which tests do you need?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Added Fasting blood sugar" })).toBeVisible();
});

test("filters tests by type", async ({ page }) => {
  await page.goto("/tests");
  await page.getByRole("button", { name: "Kidney", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Add / })).toHaveCount(2);
});

test("report: one generic error, then a watermarked PDF", async ({ page }) => {
  await page.goto("/reports");
  const attempt = async (id: string, code: string) => {
    await page.getByLabel("Booking ID").fill(id);
    await page.getByLabel("Access code").fill(code);
    await page.getByRole("button", { name: "Find my report" }).click();
  };
  const generic = page.getByText("We could not find a report with these details. Check both and try again.");
  await attempt("WRONG", "SAMPLE24");
  await expect(generic).toBeVisible();
  await attempt(`${s.bookingPrefix}-DEMO10`, "wrong");
  await expect(generic).toBeVisible();
  await attempt(`${s.bookingPrefix}-DEMO10`, "SAMPLE24");
  const link = page.getByRole("link", { name: "Open the sample report (PDF)" });
  await expect(link).toBeFocused();
  const pdf = await page.request.get((await link.getAttribute("href"))!);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await page.request.get("/api/reports/file?until=9999999999999&key=x")).status()).toBe(404);
});

test("unknown pages say so, and demos have no sitemap", async ({ page }) => {
  expect((await page.goto("/tests/not-a-test"))!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We could not find this page" })).toBeVisible();
  expect((await page.goto("/nothing"))!.status()).toBe(404);
  expect((await page.goto(`/${s.id}`))!.status()).toBe(404);
  expect((await page.request.get("/sitemap.xml")).status()).toBe(404);
});

test("the phone menu opens every main page", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Phones only");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.waitForTimeout(400);
  await accessible(page, "menu");
  await page.getByRole("link", { name: "Reports" }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "Open your report" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
