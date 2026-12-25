import { expect, test } from "@playwright/test";
import { COOKIE_NAME, accessible, logIn, press, toReview } from "./helpers";

test("logged-out visitors get no admin data", async ({ page, request, baseURL }) => {
  const id = "00000000-0000-4000-8000-000000000000";
  for (const path of ["", "/bookings", `/bookings/${id}`, "/calendar", "/patients", `/patients/${id}`, "/insights", "/staff", "/new"]) {
    await page.goto("/admin" + path);
    await expect(page, path).toHaveURL(/\/admin\/login$/);
  }
  const headers = { Origin: baseURL! };
  for (const path of ["bookings", `bookings/${id}`, "new", "times", "patients", "staff"]) {
    const r = await request.post("/api/admin/" + path, { data: {}, headers });
    expect(r.status(), path).toBe(401);
    expect(await r.text()).not.toMatch(/Demo |600000/);
  }
  const wrong = await request.post("/api/admin/login", { data: { email: "x@clinic.example", password: "wrong" }, headers });
  expect(wrong.status()).toBe(401);
  expect(wrong.headers()["set-cookie"]).toBeUndefined();
});

test("request to admin to patient, and a login cannot be forged", async ({ browser, page }, info) => {
  test.setTimeout(75_000);
  await logIn(page);
  await page.goto("/admin/bookings");
  await expect(page.getByText(/\d+ bookings, newest first/)).toBeVisible();

  const phone = await (await browser.newContext({ viewport: { width: 360, height: 740 }, baseURL: new URL(page.url()).origin })).newPage();
  const name = `Visitor ${info.project.name}`;
  await toReview(phone, info, 3, name);
  await phone.getByRole("checkbox").click();
  await press(phone, "Send request");
  await expect(phone.getByRole("heading", { name: "Request received" }).first()).toBeVisible();

  // It appears without touching the admin page.
  const saved = Date.now();
  await expect(page.getByText(name)).toBeVisible({ timeout: 30_000 });
  console.log(`${info.project.name}: appeared in admin after ${((Date.now() - saved) / 1000).toFixed(1)} s`);

  await page.getByLabel("Name, phone or request ID").fill(name);
  await expect(page.getByText("1 booking, newest first")).toBeVisible();
  expect(page.url()).not.toContain("Visitor");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByText("6000000099")).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark visit completed" })).toHaveCount(0);
  await page.getByLabel("Internal note").fill("Prefers a call first");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("Note saved")).toBeVisible();
  await page.getByRole("button", { name: "Confirm appointment" }).click();
  await expect(page.getByText("You can mark it completed or no-show once the appointment starts.")).toBeVisible();
  await accessible(page, "admin detail");

  await phone.reload();
  await expect(phone.getByRole("heading", { name: "Appointment confirmed", level: 1 })).toBeVisible();
  await expect(phone.getByText("Prefers a call first")).toHaveCount(0);

  const url = new URL(page.url());
  const cookie = (await page.context().cookies()).find((c) => c.name === COOKIE_NAME)!;
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Strict" });
  const forged = await phone.request.post(url.origin + "/api/admin/bookings", { data: {}, headers: { Origin: url.origin, Cookie: `${COOKIE_NAME}=${cookie.value}x` } });
  expect(forged.status()).toBe(401);

  // Cancelling asks first.
  await page.getByRole("button", { name: "Cancel appointment" }).click();
  await page.getByRole("button", { name: "Keep appointment" }).click();
  await expect(page.getByRole("button", { name: "Cancel appointment" })).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto(url.href);
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("the demo login belongs to this clinic only", async ({ request, baseURL }) => {
  const r = await request.post("/api/admin/login", { data: { email: "admin@nirog.example", password: "demo-lab-990" }, headers: { Origin: baseURL! } });
  expect(r.status()).toBe(401);
});
