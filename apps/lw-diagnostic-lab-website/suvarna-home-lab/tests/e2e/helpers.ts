import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { brand } from "../../sites/index";

export const next = (p: Page, name: string) => p.getByRole("button", { name, exact: true }).filter({ visible: true }).click();
export const times = (p: Page) => p.locator("label:has([role=radio]:not([data-disabled]))");

export async function accessible(p: Page, name: string) {
  const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${name}: ${v.id} ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} sideways scroll`).toBeLessThanOrEqual(0);
}

export const COOKIE_NAME = `lw_admin_${brand.id}`;
