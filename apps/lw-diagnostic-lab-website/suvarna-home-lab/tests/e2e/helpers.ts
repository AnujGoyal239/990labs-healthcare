import { logInAs } from "@990labs/core/testing/browser";
import type { Page } from "@playwright/test";
import { brand } from "../../sites/index";

export { SIGNED_IN, accessible, press as next, times } from "@990labs/core/testing/browser";
export const COOKIE_NAME = `lw_admin_${brand.id}`;
export const logIn = (p: Page) => logInAs(p, `admin@${brand.id}.example`, "demo-lab-990");
