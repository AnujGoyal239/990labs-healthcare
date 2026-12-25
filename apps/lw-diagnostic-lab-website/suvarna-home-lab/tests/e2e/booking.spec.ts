import { expect, test, type Page } from "@playwright/test";
import { brand } from "../../sites/index";
import { rupees } from "@990labs/core/lib/money";
import { accessible, next, times } from "./helpers";

const total = rupees((brand.prices.fbs + brand.prices.cbc + brand.collectionFee) * 100);

async function toReview(p: Page) {
  await p.goto("/book");
  await p.getByLabel("Find a test").fill("sugar");
  await p.getByRole("button", { name: "Add Fasting blood sugar" }).click();
  await p.getByLabel("Find a test").fill("cbc");
  await p.getByRole("button", { name: "Add Complete blood count (CBC)" }).click();
  await next(p, "Choose place");
  await p.getByText("At home", { exact: true }).click();
  await p.getByLabel("PIN code for collection").fill(brand.areas[1]!.pin);
  await next(p, "Choose time");
  await p.getByRole("button", { name: /30 Dec|31 Dec|Tue|Wed|Thu/ }).first().click();
  await times(p).nth(Math.floor(Math.random() * 5)).click();
  await next(p, "Enter details");
  await p.getByLabel("Patient's full name").fill("Test Patient");
  await p.getByLabel("Age in years").fill("40");
  await p.getByLabel("Mobile number").fill("+91 60000 00099");
  await p.getByLabel("Address for collection").fill("1 Test Building, Kothrud");
  await next(p, "Check booking");
  await expect(p.getByRole("heading", { name: "Check and confirm" })).toBeVisible();
}

test("books two tests at home, and rapid clicks save one booking", async ({ page }) => {
  await toReview(page);
  const answers: number[] = [];
  page.on("response", (r) => { if (r.url().endsWith("/api/bookings")) answers.push(r.status()); });
  await next(page, "Confirm booking");
  await expect(page.getByText("Tick the box so the lab can use")).toBeVisible();
  await page.getByRole("checkbox").click();
  const b = page.getByRole("button", { name: "Confirm booking" }).filter({ visible: true });
  await b.evaluate((el: HTMLElement) => { el.click(); el.click(); el.click(); });
  await expect(page.getByRole("heading", { name: "Your booking is saved" })).toBeVisible();
  await expect(page.getByRole("complementary").getByText(total)).toBeVisible();
  expect(answers).toEqual([201]);
  expect(page.url()).not.toMatch(/Test|60000|new=1/);
  await accessible(page, "saved");
});

test("an unserved PIN code cannot continue, and offers the lab", async ({ page }) => {
  await page.goto("/book");
  await page.getByRole("button", { name: "Add ESR" }).click();
  await next(page, "Choose place");
  await page.getByText("At home", { exact: true }).click();
  await page.getByLabel("PIN code for collection").fill("400001");
  await expect(page.getByText("We do not collect from 400001 yet.")).toBeVisible();
  await next(page, "Choose time");
  await expect(page.getByRole("heading", { name: "Where should we take the sample?" })).toBeVisible();
  await page.getByRole("button", { name: "Visit the lab instead" }).click();
  await next(page, "Choose time");
  await expect(page.getByRole("heading", { name: "When suits you?" })).toBeVisible();
});

test("a lab-only test cannot be booked at home", async ({ page }) => {
  await page.goto("/book");
  await page.getByRole("button", { name: "Add Glucose tolerance test (GTT)" }).click();
  await next(page, "Choose place");
  await page.getByText("At home", { exact: true }).click();
  await expect(page.getByText("Glucose tolerance test (GTT) can only be done at the lab.")).toBeVisible();
});

test("keeps details when saving fails, then retries safely", async ({ page }) => {
  await toReview(page);
  await page.getByRole("checkbox").click();
  await page.route("**/api/bookings", (r) => r.abort(), { times: 1 });
  await next(page, "Confirm booking");
  await expect(page.getByText("Trying again will not book twice")).toBeVisible();
  await expect(page.getByText("Test Patient, 40 years")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Your booking is saved" })).toBeVisible();
});

test("a slot taken meanwhile returns to the times and keeps details", async ({ page }) => {
  await toReview(page);
  await page.getByRole("checkbox").click();
  await page.route("**/api/bookings", (r) => r.fulfill({ status: 409, json: { problem: "slot_full", message: "Someone just took the last place at this time. Choose another time." } }), { times: 1 });
  await next(page, "Confirm booking");
  await expect(page.getByText("Someone just took the last place")).toBeVisible();
  await expect(page.getByRole("button", { name: /30 Dec|31 Dec|Tue|Wed|Thu/ }).first()).toHaveAttribute("aria-pressed", "true");
  await times(page).first().click();
  await next(page, "Enter details");
  await expect(page.getByLabel("Patient's full name")).toHaveValue("Test Patient");
});

test("times that do not load can be loaded again; back button goes one step back", async ({ page }) => {
  await page.route("**/api/slots**", (r) => r.abort(), { times: 1 });
  await page.goto("/book");
  await page.getByRole("button", { name: "Add ESR" }).click();
  await next(page, "Choose place");
  await page.getByText("At the lab", { exact: true }).click();
  await next(page, "Choose time");
  await page.getByRole("button", { name: "Load times again" }).click();
  await expect(times(page).first()).toBeVisible();
  await accessible(page, "times");
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Where should we take the sample?" })).toBeVisible();
});

test("search with no match offers WhatsApp", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Find a test").fill("zzzz");
  await expect(page.getByText('No test found for "zzzz".')).toBeVisible();
  await expect(page.getByRole("button", { name: "Ask on WhatsApp" })).toBeVisible();
});

test("the server refuses other websites and changed prices", async ({ page, request }) => {
  await page.goto("/");
  expect((await request.post("/api/bookings", { data: {}, headers: { Origin: "https://other.example" } })).status()).toBe(403);
  expect((await request.post("/api/bookings", { data: { total: 1 }, headers: { Origin: new URL(page.url()).origin } })).status()).toBe(400);
  expect((await request.get("/booking/not-a-real-link")).status()).toBe(404);
});

test(`home and booking meet accessibility checks, with reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of ["/", "/book"]) {
      await page.goto(path);
      await page.getByRole("button", { name: "Add Complete blood count (CBC)" }).or(page.getByRole("button", { name: "Added Complete blood count (CBC)" })).first().waitFor();
      if (path === "/") await page.getByRole("button", { name: "Add Complete blood count (CBC)" }).click();
      await page.waitForLoadState("networkidle");
      await accessible(page, path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && Number(a.effect?.getTiming().duration) > 50).length);
      expect(moving).toBe(0);
    }
  });
