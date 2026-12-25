// Takes review screenshots of the other pages and the admin. Start the app first.
import { chromium } from "@playwright/test";
import fs from "node:fs";
const b = await chromium.launch();
const pages = { tests: "/tests", test: "/tests/fbs", packages: "/packages", reports: "/reports", about: "/about", contact: "/contact", privacy: "/privacy" };
async function run(w, h) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  const base = "http://nirog.localhost:3003";
  const shot = async (n, fullPage = false) => { await p.waitForTimeout(250); await p.screenshot({ path: `screenshots/p-${w}-${n}.png`, fullPage }); };
  if (w === 360) { await p.goto(base, { waitUntil: "networkidle" }); await p.getByRole("button", { name: "Menu" }).click(); await p.waitForTimeout(400); await shot("menu"); }
  for (const [n, path] of Object.entries(pages)) { await p.goto(base + path, { waitUntil: "networkidle" }); await shot(n, n !== "tests" && n !== "packages"); }
  await p.goto(base + "/book", { waitUntil: "networkidle" }); await p.getByRole("button", { name: "Add ESR" }).click(); await p.getByRole("button", { name: "Choose place", exact: true }).filter({ visible: true }).click(); await p.getByText("At home", { exact: true }).click(); await shot("place"); await p.getByLabel("PIN code for collection").fill("411038"); await p.getByRole("button", { name: "Choose time", exact: true }).filter({ visible: true }).click(); await p.getByText("Morning").waitFor(); await shot("time");
  await p.goto(base + "/admin", { waitUntil: "networkidle" }); await shot("login");
  await p.getByLabel("Email").fill("admin@nirog.example"); await p.getByLabel("Password").fill("demo-lab-990");
  await p.getByRole("button", { name: "Log in" }).click(); await p.getByText(/newest first/).waitFor(); await p.waitForLoadState("networkidle"); await shot("admin");
  await p.getByRole("link", { name: /Demo Asha/ }).click(); await p.getByText("Internal note").waitFor(); await shot("admin-detail", true);
  if (w === 360) {
    const r = await p.request.post(base + "/api/reports", { data: { id: "NPL-DEMO10", code: "SAMPLE24" }, headers: { Origin: base } });
    fs.writeFileSync("screenshots/sample-report.pdf", await (await p.request.get(base + (await r.json()).url)).body());
  }
}
await Promise.all([run(360, 740), run(1280, 860)]);
await b.close();
