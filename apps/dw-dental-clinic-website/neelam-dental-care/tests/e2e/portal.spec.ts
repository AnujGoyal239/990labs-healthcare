import { expect, test } from "@playwright/test";
import { brand } from "../../sites/index";
import { A, B } from "../helpers";
import { SIGNED_IN, accessible } from "./helpers";

test.use({ storageState: SIGNED_IN });

test("every admin page opens, fits the screen and is accessible", async ({ page }) => {
  test.setTimeout(75_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const day = (n: number) => new Date(Date.now() + n * 86_400_000 + 330 * 60_000).toISOString().slice(0, 10);
  const sunday = Array.from({ length: 7 }, (_, i) => day(i)).find((d) => new Date(d).getUTCDay() === 0)!;
  for (const path of ["", "/bookings", "/bookings?status=requested", "/calendar", `/calendar?day=${sunday}`, `/calendar?day=${day(-1)}`, "/patients", "/insights", "/insights?days=7", "/insights?days=90", "/staff", "/new"]) {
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

test("bookings filter by date, dentist and status", async ({ page }) => {
  await page.goto("/admin/bookings?status=requested");
  await expect(page.getByLabel("Status")).toHaveValue("requested");
  await page.getByLabel("Status").selectOption("completed");
  await page.getByLabel("Dentist").selectOption(B.id);
  await expect(page.getByRole("status").filter({ hasText: "newest first" })).toBeVisible();
  await expect(page.locator("main li a", { hasText: A.name })).toHaveCount(0);
  await expect(page.locator("main li a", { hasText: B.name }).first()).toBeVisible();
  await page.getByLabel("Date").fill("2020-01-01");
  await expect(page.getByText("No bookings match.")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Name, phone or request ID").fill(`${brand.bookingPrefix}-DEMO02`);
  await expect(page.getByText("1 booking, newest first")).toBeVisible();
  await expect(page.getByText("Demo Rahul Chouhan")).toBeVisible();
});

test("staff book, then move it: the old time opens and the new one closes", async ({ page, request }, info) => {
  test.setTimeout(60_000);
  const phone = info.project.name === "phone";
  await page.goto("/admin/new");
  const save = page.getByRole("button", { name: "Save as confirmed" });
  await save.click();
  await expect(page.locator("#treatment-error")).toBeVisible();
  await expect(page.getByText("Ask first, then tick the box")).toBeVisible();
  await accessible(page, "new booking errors");

  await page.getByLabel("Reason").selectOption("implant");
  // Only Dentist B places implants.
  await expect(page.getByLabel("Dentist").locator("option")).toHaveCount(2);
  await page.getByLabel("Dentist").selectOption(B.id);
  const time = page.getByLabel("Time", { exact: true });
  await expect(time).toBeEnabled();
  const pick = async (label: string, back: number) => {
    const v = await page.getByLabel(label, { exact: true }).locator("option").nth(-back).getAttribute("value");
    await page.getByLabel(label, { exact: true }).selectOption(v!);
    return v!;
  };
  const first = await pick("Time", phone ? 3 : 9);
  const name = `Walkin ${info.project.name}`;
  await page.getByLabel("Patient's full name").fill(name);
  await page.getByLabel("Mobile number").fill(phone ? "6222222221" : "6222222222");
  await page.getByRole("checkbox").last().click();
  await save.dblclick();
  await expect(page).toHaveURL(/\/admin\/bookings\/[0-9a-f-]{36}$/);

  const free = async () => ((await (await request.get(`/api/times?treatment=implant&dentist=${B.id}`)).json()).days as { times: { start: string }[] }[]).flatMap((d) => d.times.map((t) => new Date(t.start).toISOString()));
  expect(await free()).not.toContain(new Date(first).toISOString());
  await page.getByRole("button", { name: "Change time or dentist" }).click();
  await expect(page.getByLabel("New time")).toBeEnabled();
  const second = await pick("New time", phone ? 5 : 11);
  await page.getByRole("button", { name: "Save new time" }).click();
  await expect(page.getByText("Appointment moved. Tell the patient.")).toBeVisible();
  const after = await free();
  expect(after).toContain(new Date(first).toISOString());
  expect(after).not.toContain(new Date(second).toISOString());

  await page.goto("/admin/patients");
  await page.getByLabel("Name or phone").fill(name);
  expect(page.url()).not.toContain("Walkin");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { name: "1 appointment" })).toBeVisible();
  await page.getByRole("link", { name: "Book again" }).click();
  await expect(page.getByLabel("Patient's full name")).toHaveValue(name);
});

test("add and remove a staff login", async ({ page }, info) => {
  await page.goto("/admin/staff");
  const email = `${info.project.name}@clinic.example`;
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("First password").fill("long-enough-password");
  await page.getByRole("button", { name: "Add login" }).click();
  await expect(page.locator("li", { hasText: email })).toBeVisible();
  await page.getByRole("button", { name: `Remove ${email}` }).click();
  await page.getByRole("button", { name: "Yes, remove" }).click();
  await expect(page.locator("li", { hasText: email })).toHaveCount(0);
});
