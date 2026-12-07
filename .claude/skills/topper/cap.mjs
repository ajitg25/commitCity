// Records the scenes in scenes.json from http://localhost:3000 at 1920x1080 (the page itself, no desktop).
// scenes.json: [{name, path, zoomBy?, dur, cue, drift?}]  cue = JS run in the page (window.__ann.* from overlay.js)
// Writes timeline.json (trim marks per scene) and prints the webm path. DRY=1 takes screenshots instead of video.
import { chromium } from "playwright";
import fs from "node:fs";
const DRY = process.env.DRY === "1";
const BASE = process.env.BASE || "http://localhost:3000";
const OV = fs.readFileSync(new URL(process.env.OVERLAY || "./overlay.js", import.meta.url), "utf8");
const scenes = JSON.parse(fs.readFileSync("scenes.json", "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ headless: false, args: ["--window-position=3000,0", "--enable-gpu-rasterization", "--ignore-gpu-blocklist", "--hide-scrollbars"] });
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, recordVideo: DRY ? undefined : { dir: "video", size: { width: 1920, height: 1080 } } });
const page = await ctx.newPage();
const t0 = Date.now(); const T = () => (Date.now() - t0) / 1000;
const cx = 960, cy = 540, segs = [];
async function drag(x0, y0, x1, y1, ms) {
  await page.mouse.move(x0, y0, { steps: 5 }); await page.mouse.down();
  const n = 40; for (let i = 1; i <= n; i++) { await page.mouse.move(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); await sleep(ms / n); }
  await page.mouse.up();
}
async function zoom(dy) { for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, dy / 10); await sleep(120); } }
for (const s of scenes) {
  await page.goto(BASE + s.path, { waitUntil: "networkidle" }); await sleep(1800);
  await page.evaluate(OV);
  if (s.zoomBy) { await zoom(s.zoomBy); await sleep(600); }
  await page.mouse.move(cx, cy + 200);
  const a = T(), end = a + s.dur;
  await page.evaluate(s.cue);
  let mv;
  if (s.path.startsWith("/leaderboard")) mv = (async () => { await page.mouse.move(cx, cy); await page.evaluate(() => scrollTo({ top: 120, behavior: "smooth" })); await sleep(s.dur * 900); })();
  else mv = drag(cx - (s.drift ?? 150), cy + 150, cx + (s.drift ?? 150), cy + 150, s.dur * 920);
  if (DRY) { await sleep(Math.min(s.dur, 3.2) * 1000); await page.screenshot({ path: `shot-${s.name}.png` }); }
  await Promise.race([mv, sleep(s.dur * 1000)]);
  const rest = end - T(); if (rest > 0 && !DRY) await sleep(rest * 1000);
  segs.push({ name: s.name, a: +a.toFixed(2), b: +T().toFixed(2) });
  console.log(s.name, a.toFixed(1), T().toFixed(1));
  await page.evaluate("window.__ann.card();window.__ann.unbig();window.__ann.top()");
}
fs.writeFileSync("timeline.json", JSON.stringify(segs, null, 1));
const v = page.video(); await ctx.close();
if (v) console.log("VIDEO", await v.path());
await browser.close();
