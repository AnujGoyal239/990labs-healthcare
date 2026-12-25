import { logInAs, press, times } from "@990labs/core/testing/browser";
import { expect, type Page, type TestInfo } from "@playwright/test";
import { brand } from "../../sites/index";

export { SIGNED_IN, accessible, press, times } from "@990labs/core/testing/browser";
export const COOKIE_NAME = `dw_admin_${brand.id}`;
export const logIn = (p: Page) => logInAs(p, `admin@${brand.id}.example`, "demo-dental-990");
export const chip = (p: Page) => p.getByRole("group", { name: "Day" }).getByRole("button");

/** Each saving test gets its own open day, so tests that run together never want the same time. */
export async function pickTime(p: Page, info: TestInfo, slot: number) {
  await expect(times(p).first()).toBeVisible();
  const open = chip(p).filter({ hasNotText: /Closed|Full/ });
  await open.nth(1 + slot * 2 + (info.project.name === "phone" ? 0 : 1)).click();
  await times(p).first().click();
}
export async function fillPatient(p: Page, name = "Test Patient") {
  await p.getByLabel("Patient's full name").fill(name);
  await p.getByLabel("Mobile number").fill("+91 60000 00099");
  await p.getByText("No, first visit", { exact: true }).click();
  await p.getByRole("radiogroup", { name: "Is the patient under 18?" }).getByText("No", { exact: true }).click();
}
export async function toReview(p: Page, info: TestInfo, slot: number, name?: string) {
  await p.goto("/book");
  await p.getByText("Teeth cleaning", { exact: true }).click();
  await press(p, "Choose dentist");
  await p.getByText("Any available dentist", { exact: true }).filter({ visible: true }).first().click();
  await press(p, "Choose time");
  await pickTime(p, info, slot);
  await press(p, "Enter details");
  await fillPatient(p, name);
  await press(p, "Check request");
  await expect(p.getByRole("heading", { name: "Check and send" })).toBeVisible();
}
