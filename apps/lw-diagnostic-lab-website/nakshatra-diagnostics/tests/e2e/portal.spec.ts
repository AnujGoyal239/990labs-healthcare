import { expect, test } from "@playwright/test";
import { brand } from "../../sites/index";
import { rupees } from "@990labs/core/lib/money";
import { SIGNED_IN, accessible } from "./helpers";

test.use({ storageState: SIGNED_IN });

test("every admin page opens, fits the screen and is accessible", async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  for (const path of ["", "/bookings", "/bookings?status=collected", "/schedule", "/patients", "/tests", "/insights", "/insights?days=7", "/insights?days=90", "/staff", "/new"]) {
    expect((await page.goto("/admin" + path))!.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), path).toHaveCount(1);
    await page.waitForLoadState("networkidle");
    await accessible(page, "admin" + path);
  }
  await page.goto("/admin/patients");
  await page.locator("main li a").first().click();
  await expect(page.getByRole("heading", { name: "Details" })).toBeVisible();
  await accessible(page, "patient");
  expect(errors).toEqual([]);
});

test("staff book for a patient, move the time, and find them again", async ({ page }, info) => {
  test.setTimeout(60_000);
  await page.goto("/admin/new");
  const save = page.getByRole("button", { name: "Save booking" });
  await save.click();
  await expect(page.getByText("Choose at least one test")).toBeVisible();
  await expect(page.getByText("Ask the patient, then tick the box")).toBeVisible();
  await accessible(page, "new booking errors");

  await page.getByLabel("Find a test or package").fill("sugar");
  await page.getByRole("button", { name: /^Add Fasting sugar/ }).click();
  await page.getByText("At home", { exact: true }).click();
  await page.getByLabel("Area").selectOption(brand.areas[0]!.pin);
  await page.getByLabel("Address for collection").fill("7 Test Building, Test Road");
  const time = page.getByLabel("Time", { exact: true });
  await expect(time).toBeEnabled();
  await time.selectOption({ index: info.project.name === "phone" ? 14 : 18 });
  const name = `Walkin ${info.project.name}`;
  await page.getByLabel("Patient's full name").fill(name);
  await page.getByLabel("Age in years").fill("51");
  await page.getByLabel("Mobile number").fill(info.project.name === "phone" ? "6222222221" : "6222222222");
  await page.getByRole("checkbox").click();
  await expect(page.getByText(rupees((brand.prices.fbs + brand.collectionFee) * 100), { exact: true })).toBeVisible();
  await save.dblclick();
  await expect(page).toHaveURL(/\/admin\/bookings\/[0-9a-f-]{36}$/);
  await expect(page.getByText(`by admin@${brand.id}.example`)).toBeVisible();

  await page.getByRole("button", { name: "Change the time" }).click();
  await expect(page.getByLabel("New time")).toBeEnabled();
  await page.getByLabel("New time").selectOption({ index: info.project.name === "phone" ? 22 : 26 });
  await page.getByRole("button", { name: "Save new time" }).click();
  await expect(page.getByText(/^Moved to /)).toBeVisible();

  await page.goto("/admin/patients");
  await page.getByLabel("Name or phone").fill(name);
  await expect(page.getByText("1 patient, 0 with more than one booking")).toBeVisible();
  expect(page.url()).not.toContain("Walkin");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { name: "1 booking" })).toBeVisible();
  await page.getByRole("link", { name: "Book again" }).click();
  await expect(page.getByLabel("Patient's full name")).toHaveValue(name);
});

test("closing a time removes it from the website", async ({ page, request }, info) => {
  const day = new Date(Date.now() + (info.project.name === "phone" ? 4 : 5) * 86_400_000 + 330 * 60_000).toISOString().slice(0, 10);
  const states = async () => ((await (await request.get("/api/slots?mode=home")).json()).days as { day: string; slots: { state: string }[] }[]).find((d) => d.day === day)!.slots.map((s) => s.state);
  await page.goto(`/admin/schedule?day=${day}`);
  await page.getByRole("button", { name: /^Close time for .*home visits$/ }).first().click();
  await expect(page.getByText("Closed to new bookings").first()).toBeVisible();
  expect((await states())[0]).toBe("closed");
  await page.getByRole("button", { name: /^Open time/ }).first().click();
  await expect(page.getByText("Closed to new bookings")).toHaveCount(0);
  expect((await states())[0]).not.toBe("closed");
});

test("add and remove a staff login", async ({ page }, info) => {
  await page.goto("/admin/staff");
  const email = `${info.project.name}@lab.example`;
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("First password").fill("short");
  await page.getByRole("button", { name: "Add login" }).click();
  await expect(page.getByText("Use 12 characters or more")).toBeVisible();
  await page.getByLabel("First password").fill("long-enough-password");
  await page.getByRole("button", { name: "Add login" }).click();
  await expect(page.locator("li", { hasText: email })).toBeVisible();
  await page.getByRole("button", { name: `Remove ${email}` }).click();
  await page.getByRole("button", { name: "Yes, remove" }).click();
  await expect(page.locator("li", { hasText: email })).toHaveCount(0);
});
