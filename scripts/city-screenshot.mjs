#!/usr/bin/env node
// Screenshots the live city (/world) to data/snapshots/YYYY-MM-DD.jpg (+ latest.jpg).
// Needs `playwright` with chromium installed. Headless uses software WebGL (SwiftShader).
import { chromium } from "playwright";
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";

const BASE = process.env.SNAPSHOT_URL ?? "https://www.gitropolis.space";
const today = process.env.SNAPSHOT_DATE ?? new Date().toISOString().slice(0, 10);
const OUT_DIR = path.join(process.cwd(), "data", "snapshots");
await mkdir(OUT_DIR, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/world`, { waitUntil: "networkidle", timeout: 60_000 });
  await page.waitForSelector("canvas", { timeout: 30_000 });
  await page.waitForTimeout(6_000); // let towers load
  await page.getByRole("button", { name: /Overview/i }).first().click({ timeout: 5_000 }).catch(() => {});
  await page.waitForTimeout(5_000); // let the camera settle on the wide view
  const file = path.join(OUT_DIR, `${today}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 85 });
  await copyFile(file, path.join(OUT_DIR, "latest.jpg"));
  console.log(`Saved ${file}`);
} finally {
  await browser.close();
}
