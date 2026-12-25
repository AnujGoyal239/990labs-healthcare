// Measures loading on a simulated mid-range phone over slow 4G. Start the production app first.
import fs from "node:fs";
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
const chrome = await launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox"] });
const base = `http://localhost:${JSON.parse(fs.readFileSync("package.json", "utf8")).config.port}`;
for (const path of ["/", "/tests", "/book"]) {
  const { lhr } = await lighthouse(base + path, { port: chrome.port, onlyCategories: ["performance"], logLevel: "silent" });
  const v = (k) => lhr.audits[k].displayValue;
  console.log(path, "| LCP", v("largest-contentful-paint"), "| FCP", v("first-contentful-paint"), "| layout shift", v("cumulative-layout-shift"), "| blocking", v("total-blocking-time"), "| size", v("total-byte-weight"));
}
try { await chrome.kill(); } catch { /* Windows can keep the temporary folder busy. */ }
