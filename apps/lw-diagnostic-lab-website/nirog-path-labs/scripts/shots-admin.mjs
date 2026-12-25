// Takes review screenshots of every admin page. Start the website first.
import fs from "node:fs";
import { chromium } from "@playwright/test";
import { brand } from "../sites/brand.ts";
const base = `http://localhost:${JSON.parse(fs.readFileSync("package.json", "utf8")).config.port}`;
const b = await chromium.launch();
const pages = { today: "", bookings: "/bookings", schedule: "/schedule", patients: "/patients", tests: "/tests", insights: "/insights", staff: "/staff", new: "/new" };
const ctx = await b.newContext();
await ctx.request.post(base + "/api/admin/login", { data: { email: `admin@${brand.id}.example`, password: "demo-lab-990" }, headers: { Origin: base } });
const state = await ctx.storageState();
await Promise.all([[360, 740], [1280, 860]].map(async ([width, height]) => {
  const p = await (await b.newContext({ viewport: { width, height }, storageState: state })).newPage();
  const shot = async (n) => { await p.waitForLoadState("networkidle"); await p.screenshot({ path: `screenshots/a-${width}-${n}.png`, fullPage: true }); };
  for (const [n, path] of Object.entries(pages)) { await p.goto(base + "/admin" + path); await shot(n); }
  await p.goto(base + "/admin/patients"); await p.locator("main li a").first().click(); await p.getByText("Last address").waitFor(); await shot("patient");
  await p.goto(base + "/admin/bookings"); await p.locator("main li a").first().click(); await p.getByText("Internal note").waitFor(); await shot("booking");
}));
await b.close();
