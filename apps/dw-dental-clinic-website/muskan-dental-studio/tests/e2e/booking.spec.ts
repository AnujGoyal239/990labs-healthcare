import { expect, test } from "@playwright/test";
import { A, B } from "../helpers";
import { accessible, chip, fillPatient, pickTime, press, times, toReview } from "./helpers";

test("requests a cleaning, and rapid clicks save one request", async ({ page }, info) => {
  await toReview(page, info, 0);
  const answers: number[] = [];
  page.on("response", (r) => { if (r.url().endsWith("/api/appointments")) answers.push(r.status()); });
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await press(page, "Send request");
  await expect(page.getByText("Tick the box so the clinic can use these details.")).toBeVisible();
  await accessible(page, "review");
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: "Send request" }).filter({ visible: true }).evaluate((el: HTMLElement) => { el.click(); el.click(); el.click(); });
  await expect(page.getByRole("heading", { name: "Request received" }).first()).toBeVisible();
  await expect(page.getByText("It is not confirmed yet.")).toBeVisible();
  expect(answers).toEqual([201]);
  await expect(page).toHaveURL(/\/booking\/[^?]{20,}$/);
  expect(page.url()).not.toMatch(/Test|60000/);
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
  await accessible(page, "saved");
});

test("a child needs a guardian, who gives the consent", async ({ page, request }, info) => {
  await page.goto("/treatments/children");
  await page.getByRole("link", { name: /^Book/ }).filter({ visible: true }).first().click();
  await expect(page.getByRole("radio", { name: /Children's dental visit/ })).toBeChecked();
  await press(page, "Choose dentist");
  // Dentist B does not see children, so he is not offered.
  await expect(page.getByRole("radio")).toHaveCount(2);
  await page.getByRole("radio", { name: new RegExp(A.name) }).click();
  await press(page, "Choose time");
  await pickTime(page, info, 1);
  await press(page, "Enter details");
  await fillPatient(page, "Test Child");
  await page.getByRole("radiogroup", { name: "Is the patient under 18?" }).getByText("Yes", { exact: true }).click();
  const sent: string[] = [];
  page.on("request", (r) => { if (r.url().endsWith("/api/appointments")) sent.push(r.postData()!); });
  await press(page, "Check request");
  await expect(page.getByLabel("Parent or guardian's full name")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Who is the patient?" })).toBeVisible();
  // The message must be readable, not hidden behind the fixed bar on phones.
  await page.waitForTimeout(300);
  const message = (await page.locator("#guardian-error").boundingBox())!;
  expect(message.y + message.height).toBeLessThan(page.viewportSize()!.height - (info.project.name === "phone" ? 66 : 0));
  await accessible(page, "guardian error");
  await page.getByLabel("Parent or guardian's full name").fill("Test Guardian");
  await press(page, "Check request");
  await expect(page.getByText(/I am Test Guardian, the patient's parent or guardian/)).toBeVisible();
  await page.getByRole("checkbox").click();
  await press(page, "Send request");
  await expect(page.getByRole("heading", { name: "Request received" }).first()).toBeVisible();
  // The server has the same rule, so the form cannot be skipped.
  const r = await request.post("/api/appointments", { headers: { Origin: new URL(page.url()).origin }, data: { ...JSON.parse(sent[0]!), key: crypto.randomUUID(), guardian: "" } });
  expect(r.status()).toBe(400);
});

test("breaks, days off and leave are never offered", async ({ page, request }) => {
  const days = async (dentist: string) => ((await (await request.get(`/api/times?treatment=cleaning&dentist=${dentist}`)).json()).days) as { day: string; work: boolean; times: { start: string; end: string }[] }[];
  const asha = await days(A.id);
  const clock = (t: string) => new Date(new Date(t).getTime() + 330 * 60_000).toISOString().slice(11, 16);
  for (const d of asha) {
    for (const t of d.times) expect(clock(t.end) <= "13:30" || clock(t.start) >= "14:30", t.start).toBe(true);
    if (new Date(d.day).getUTCDay() === 0) expect(d.times).toEqual([]);
  }
  // Sundays, plus one demo day of leave.
  const away = asha.filter((d) => !d.work && new Date(d.day).getUTCDay() !== 0);
  expect(away).toHaveLength(1);
  await page.goto(`/book?treatment=cleaning&dentist=${A.id}`);
  await press(page, "Choose dentist");
  await press(page, "Choose time");
  await expect(times(page).first()).toBeVisible();
  await chip(page).nth(asha.indexOf(away[0]!)).click();
  await expect(page.getByText(`${A.name} is not here on this day.`)).toBeVisible();
  await accessible(page, "day away");
});

test("the urgent choice shows emergency advice before anything else", async ({ page }) => {
  await page.goto("/book");
  await page.getByText("Pain, swelling or a broken tooth").click();
  await expect(page.getByText(/Go to the nearest hospital emergency department now/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Call the clinic now" }).or(page.getByRole("link", { name: "Call the clinic now" }))).toBeVisible();
  await accessible(page, "urgent");
});

test("keeps details when sending fails, then retries safely", async ({ page }, info) => {
  await toReview(page, info, 2);
  await page.getByRole("checkbox").click();
  await page.route("**/api/appointments", (r) => r.abort(), { times: 1 });
  await press(page, "Send request");
  await expect(page.getByText("Trying again will not send it twice")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Request received" }).first()).toBeVisible();
});

test("a time taken meanwhile goes back to the times and keeps details", async ({ page }, info) => {
  await toReview(page, info, 0);
  await page.getByRole("checkbox").click();
  await page.route("**/api/appointments", (r) => r.fulfill({ status: 409, json: { problem: "taken", message: "Someone just took this time. Choose another time." } }), { times: 1 });
  await press(page, "Send request");
  await expect(page.getByText("Someone just took this time.")).toBeVisible();
  await times(page).last().click();
  await press(page, "Enter details");
  await expect(page.getByLabel("Patient's full name")).toHaveValue("Test Patient");
});

test("times that do not load can be loaded again, and back goes one step back", async ({ page }) => {
  await page.route("**/api/times**", (r) => r.abort(), { times: 1 });
  await page.goto(`/book?treatment=cleaning&dentist=${B.id}`);
  await press(page, "Choose dentist");
  await expect(page.getByRole("radio", { name: new RegExp(B.name) })).toBeChecked();
  await press(page, "Choose time");
  await page.getByRole("button", { name: "Load times again" }).click();
  await expect(times(page).first()).toBeVisible();
  await press(page, "Enter details");
  await expect(page.getByText("Choose a free time to continue.")).toBeVisible();
  await accessible(page, "times");
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Who would you like to see?" })).toBeVisible();
});

test("the server refuses other websites and unknown links", async ({ page, request }) => {
  await page.goto("/");
  expect((await request.post("/api/appointments", { data: {}, headers: { Origin: "https://other.example" } })).status()).toBe(403);
  expect((await request.post("/api/appointments", { data: {}, headers: { Origin: new URL(page.url()).origin } })).status()).toBe(400);
  expect((await request.get("/booking/not-a-real-link")).status()).toBe(404);
});
