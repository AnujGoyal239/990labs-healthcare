import { expect, test } from "@playwright/test";
import { priceText } from "../../src/lib/site-view";
import { B } from "../helpers";
import { brand as s } from "../../sites/index";
import { treatmentIds } from "../../sites/treatments";
import { accessible } from "./helpers";

const pages = ["/", "/treatments", ...treatmentIds.map((t) => `/treatments/${t}`), "/dentists", "/clinic", "/contact", "/book", "/privacy", "/terms", "/admin/login"];

test("the settings file brands every page, and no page makes a risky claim", async ({ page }) => {
  test.setTimeout(90_000);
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
    expect(text, path).not.toMatch(/painless|best dentist|guarantee|testimonial|before and after/i);
    expect(await page.title(), path).toContain(s.name);
    expect(await page.evaluate(() => document.documentElement.style.getPropertyValue("--brand")), path).toBe(s.colours.brand);
    await accessible(page, path);
  }
  expect(errors).toEqual([]);
});

test("each reason changes the smile and explains itself in words", async ({ page }) => {
  await page.goto("/");
  for (const g of ["Something hurts", "A check-up or clean", "Straighter teeth", "A missing or weak tooth", "Whiter teeth", "A visit for my child"]) {
    const b = page.getByRole("button", { name: g, exact: true });
    await b.click();
    await expect(b).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(350);
    await accessible(page, g);
  }
  if (s.home === "smile") await expect(page.locator("svg.smile").first()).toHaveAttribute("data-look", "children");
  else await expect(page.locator("svg.close-up")).toBeVisible();
});

test("reduced motion stops the opening animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Straighter teeth" }).click();
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && Number(a.effect?.getTiming().duration) > 50).length)).toBe(0);
});

test("a treatment page starts a booking for that treatment, and a dentist page for that dentist", async ({ page }) => {
  await page.goto("/treatments/implant");
  await page.locator('main a[href^="/book?"]').first().click();
  await expect(page.getByRole("radio", { name: /Replace a missing tooth/ })).toBeChecked();
  // So do the Book buttons that are always on screen.
  await page.goto("/treatments/braces");
  await page.locator("header a[href^='/book'], nav[aria-label='Quick actions'] a").filter({ visible: true }).first().click();
  await expect(page.getByRole("radio", { name: /Straighten teeth/ })).toBeChecked();
  await page.goto("/dentists");
  await page.getByRole("link", { name: `Book with ${B.name}` }).click();
  await expect(page).toHaveURL(new RegExp(`dentist=${B.id}`));
});

test("starting prices say the final cost depends on the examination", async ({ page }) => {
  await page.goto("/treatments/cleaning");
  await expect(page.getByText(priceText(s.treatments.cleaning.price)!).first()).toBeVisible();
  await expect(page.getByText(/final cost depends on the examination/).first()).toBeVisible();
  await page.goto("/treatments/implant");
  await expect(page.getByText("Consultation required").first()).toBeVisible();
});

test("unknown pages say so, and demos have no sitemap", async ({ page }) => {
  expect((await page.goto("/treatments/not-a-treatment"))!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We could not find this page" })).toBeVisible();
  expect((await page.goto("/nothing"))!.status()).toBe(404);
  expect((await page.goto(`/${s.id}`))!.status()).toBe(404);
  expect((await page.request.get("/sitemap.xml")).status()).toBe(404);
});

test("the phone menu opens the pages", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "Phones only");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.waitForTimeout(400);
  await accessible(page, "menu");
  await page.getByRole("dialog").getByRole("link", { name: "Dentists" }).click();
  await expect(page.getByRole("heading", { name: "The dentists" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
