import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** Presses the visible button. Booking pages have one for phones and one for computers. */
export const press = (p: Page, name: string) => p.getByRole("button", { name, exact: true }).filter({ visible: true }).click();
export const times = (p: Page) => p.locator("label:has([role=radio]:not([data-disabled]))");

export async function accessible(p: Page, name: string) {
  const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${name}: ${v.id} ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} sideways scroll`).toBeLessThanOrEqual(0);
}

export async function logInAs(p: Page, email: string, password: string) {
  await p.goto("/admin");
  await expect(p).toHaveURL(/\/admin\/login$/);
  await p.getByLabel("Email").fill(email);
  await p.getByLabel("Password").fill(password);
  await p.getByRole("button", { name: "Log in" }).click();
  await expect(p.getByRole("button", { name: "Log out" }).filter({ visible: true })).toBeVisible();
}

/** One shared login, because the login limit also applies to tests. */
export const SIGNED_IN = path.join(process.env.APP_E2E_DIR!, "signed-in.json");
