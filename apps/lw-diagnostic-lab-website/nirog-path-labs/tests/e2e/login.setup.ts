import { test } from "@playwright/test";
import { SIGNED_IN, logIn } from "./helpers";

test("log in once for the admin tests", async ({ page }) => {
  await logIn(page);
  await page.context().storageState({ path: SIGNED_IN });
});
