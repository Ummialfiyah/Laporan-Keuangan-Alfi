import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const [, , path = "/", out = "artifacts/home.png", width = "1440", height = "900", full = "false"] = process.argv;
const url = path.startsWith("http") ? path : `http://127.0.0.1:3000${path}`;
mkdirSync(dirname(out), { recursive: true });

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: Number(width), height: Number(height) },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
const errors = [];
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
});
page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1200);
if (full === "true") {
  await page.screenshot({ path: out, fullPage: true });
} else {
  await page.screenshot({ path: out });
}
console.log(`saved ${out} (${width}x${height})`);
if (errors.length) console.log("ERRORS:\n" + errors.join("\n"));
await browser.close();
