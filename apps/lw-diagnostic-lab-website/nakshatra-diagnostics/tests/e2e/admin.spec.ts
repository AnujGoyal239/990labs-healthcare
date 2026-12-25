import { expect, test, type Page } from "@playwright/test";
import { brand } from "../../sites/index";
import { COOKIE_NAME, accessible, next, times } from "./helpers";

async function logIn(p: Page) {
  await p.goto("/admin");
  await expect(p).toHaveURL(/\/admin\/login$/);
  await p.getByLabel("Email").fill(`admin@${brand.id}.example`);
  await p.getByLabel("Password").fill("demo-lab-990");
  await p.getByRole("button", { name: "Log in" }).click();
  await expect(p.getByRole("button", { name: "Log out" })).toBeVisible();
}

test("logged-out visitors get no admin data", async ({ page, request, baseURL }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin/bookings/00000000-0000-4000-8000-000000000000");
  await expect(page).toHaveURL(/\/admin\/login$/);
  const headers = { Origin: baseURL! };
  for (const path of ["/api/admin/bookings", "/api/admin/bookings/00000000-0000-4000-8000-000000000000"]) {
    const r = await request.post(path, { data: {}, headers });
    expect(r.status()).toBe(401);
    expect(await r.text()).not.toMatch(/Demo |600000/);
  }
  const wrong = await request.post("/api/admin/login", { data: { email: "x@lab.example", password: "wrong" }, headers });
  expect(wrong.status()).toBe(401);
  expect(wrong.headers()["set-cookie"]).toBeUndefined();
});

test("booking to admin to patient, and a login cannot be forged", async ({ browser, page }, info) => {
  test.setTimeout(75_000);
  await logIn(page);
  await expect(page.getByText(/\d+ bookings, newest first/)).toBeVisible();
  await accessible(page, "admin list");

  // A patient books two tests on their own phone.
  const phone = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  const name = `Visitor ${info.project.name}`;
  await phone.goto(new URL("/book", page.url()).href);
  await phone.getByRole("button", { name: "Add ESR" }).click();
  await phone.getByRole("button", { name: "Add TSH" }).click();
  await next(phone, "Choose place");
  await phone.getByText("At the lab", { exact: true }).click();
  await next(phone, "Choose time");
  await phone.getByRole("button", { name: /Wed/ }).click();
  await times(phone).first().click();
  await next(phone, "Enter details");
  await phone.getByLabel("Patient's full name").fill(name);
  await phone.getByLabel("Age in years").fill("40");
  await phone.getByLabel("Mobile number").fill("6000000098");
  await next(phone, "Check booking");
  await phone.getByRole("checkbox").click();
  await next(phone, "Confirm booking");
  await expect(phone.getByRole("heading", { name: "Your booking is saved" })).toBeVisible();

  // It appears without touching the admin page.
  const saved = Date.now();
  await expect(page.getByText(name)).toBeVisible({ timeout: 30_000 });
  console.log(`${info.project.name}: appeared in admin after ${((Date.now() - saved) / 1000).toFixed(1)} s`);

  await page.getByLabel("Name, phone or booking ID").fill(name);
  await expect(page.getByText("1 booking, newest first")).toBeVisible();
  expect(page.url()).not.toContain("Visitor");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByText("6000000098")).toBeVisible();
  await accessible(page, "admin detail");
  await page.getByLabel("Internal note").fill("Prefers a call first");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("Note saved")).toBeVisible();
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page.getByRole("button", { name: "Mark sample collected" })).toBeVisible();

  await phone.reload();
  await expect(phone.getByRole("heading", { name: "Confirmed by the lab" })).toBeVisible();
  await expect(phone.getByText("Prefers a call first")).toHaveCount(0);

  const url = new URL(page.url());
  const cookie = (await page.context().cookies()).find((c) => c.name === COOKIE_NAME)!;
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Strict" });
  // A changed session is refused. Other labs have their own database and logins.
  const forged = await phone.request.post(url.origin + "/api/admin/bookings", { data: {}, headers: { Origin: url.origin, Cookie: `${COOKIE_NAME}=${cookie.value}x` } });
  expect(forged.status()).toBe(401);

  // Cancelling asks first.
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByRole("button", { name: "Keep booking" }).click();
  await expect(page.getByRole("button", { name: "Mark sample collected" })).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto(url.href);
  await expect(page).toHaveURL(/\/admin\/login$/);
});
