// Full home pages of every brand at both sizes. Scrolls first so that every photo loads.
import { chromium } from "@playwright/test";
const b = await chromium.launch();
await Promise.all(["nirog", "sample2", "sample3"].flatMap((s) => [360, 1280].map(async (w) => {
  const p = await (await b.newContext({ viewport: { width: w, height: w === 360 ? 740 : 860 } })).newPage();
  await p.goto(`http://${s}.localhost:3003/`, { waitUntil: "networkidle" });
  await p.waitForTimeout(700);
  await p.screenshot({ path: `screenshots/h-${s}-${w}.png` });
  for (let y = 0; y < 9000; y += 600) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(60); }
  await p.waitForLoadState("networkidle");
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.addStyleTag({ content: "nav[aria-label='Quick actions']{display:none!important}" });
  await p.screenshot({ path: `screenshots/h-${s}-${w}-full.png`, fullPage: true });
})));
await b.close();
