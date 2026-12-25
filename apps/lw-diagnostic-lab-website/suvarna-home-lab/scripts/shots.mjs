// Takes review screenshots of the home page and booking flow. Start the app first.
import { chromium } from "@playwright/test";
const only = process.argv[2];
const b = await chromium.launch();
const sizes = { 360: { width: 360, height: 740 }, 1280: { width: 1280, height: 860 } };
const hosts = { nirog: "nirog.localhost", sample2: "sample2.localhost", sample3: "sample3.localhost" };
const pin = { nirog: "411038", sample2: "440010", sample3: "422003" };
async function run(site, w) {
  const ctx = await b.newContext({ viewport: sizes[w], deviceScaleFactor: w === "360" ? 2 : 1, hasTouch: w === "360" });
  const p = await ctx.newPage();
  const bad = [];
  p.on("console", (m) => m.type() === "error" && bad.push(m.text()));
  p.on("pageerror", (e) => bad.push(String(e)));
  const shot = (n, full = false) => p.screenshot({ path: `screenshots/${site}-${w}-${n}.png`, fullPage: full });
  const wide = async (n) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) bad.push(`${n} overflows by ${o}px`); };
  await p.goto(`http://${hosts[site]}:3003/`, { waitUntil: "networkidle" });
  await p.waitForTimeout(900);
  await shot("1-home"); await shot("1-home-full", true); await wide("home");
  const add = (n) => p.getByRole("button", { name: `Add ${n}`, exact: true }).first().click();
  await add("Complete blood count (CBC)"); await add("Fasting blood sugar"); await p.waitForTimeout(500);
  await shot("2-home-added");
  if (site === "nirog" || w === "360") {
    await p.goto(`http://${hosts[site]}:3003/book`, { waitUntil: "networkidle" });
    await shot("3-tests"); await wide("tests");
    const next = (n) => p.getByRole("button", { name: n, exact: true }).filter({ visible: true }).click();
    await next("Choose place"); await p.getByText("At home", { exact: true }).click(); await p.getByLabel("PIN code for collection").fill(pin[site]);
    await p.waitForTimeout(400); await shot("4-place");
    await next("Choose time"); await p.getByRole("button", { name: /Tomorrow/ }).click();
    await p.locator("label:has([role=radio]:not([data-disabled]))").nth(1).click(); await p.waitForTimeout(400); await shot("5-time"); await wide("time");
    await next("Enter details"); await next("Check booking"); await p.waitForTimeout(400); await shot("6-details-errors");
    await p.getByLabel("Patient's full name").fill("Demo Priya Sane"); await p.getByLabel("Age in years").fill("34"); await p.getByLabel("Mobile number").fill("+91 60000 00077");
    await p.getByLabel("Address for collection").fill("Flat 12, Demo Building, near the park");
    await next("Check booking"); await p.waitForTimeout(400); await shot("7-review", true); await wide("review");
    await p.getByRole("checkbox").click(); await next("Confirm booking");
    await p.waitForURL(/\/booking\//, { timeout: 15000 }); await p.waitForTimeout(1000); await shot("8-done", true); await wide("done");
  }
  await ctx.close();
  console.log(site, w, bad.length ? bad : "no console errors, no sideways scroll");
}
const jobs = Object.keys(hosts).filter((s) => !only || s === only).flatMap((s) => ["360", "1280"].map((w) => run(s, w).catch((e) => console.log(s, w, "FAILED", e.message.slice(0, 600)))));
await Promise.all(jobs);
await b.close();
