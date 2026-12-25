// Measures loading on a simulated mid-range phone over slow 4G. Start the production app first.
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
const chrome = await launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox"] });
const pages = [["sample2", "/"], ["sample3", "/"], ["nirog", "/book"], ["nirog", "/tests"], ["nirog", "/"]];
for (const [site, path] of pages) {
  const { lhr } = await lighthouse(`http://${site}.localhost:3003${path}`, { port: chrome.port, onlyCategories: ["performance"], logLevel: "silent" });
  const v = (k) => lhr.audits[k].displayValue;
  console.log(site, path, "| LCP", v("largest-contentful-paint"), "| FCP", v("first-contentful-paint"), "| layout shift", v("cumulative-layout-shift"), "| blocking", v("total-blocking-time"), "| size", v("total-byte-weight"));
}
try { await chrome.kill(); } catch { /* Windows can keep the temporary folder busy. */ }
