// Puts several screenshots side by side: node scripts/sheet.mjs out.png height a.png b.png
import { chromium } from "@playwright/test";
import fs from "node:fs";
const [out, h, ...files] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1800, height: 900 } });
await p.setContent(`<body style="margin:8px;display:flex;gap:10px;background:#999;width:max-content;align-items:start">${files.map((f) => `<img style="height:${h}px" src="data:image/png;base64,${fs.readFileSync("screenshots/" + f + ".png").toString("base64")}">`).join("")}`);
await p.waitForTimeout(200);
await p.locator("body").screenshot({ path: "screenshots/" + out });
await b.close();
