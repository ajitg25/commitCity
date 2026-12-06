import { chromium } from "playwright";
import fs from "node:fs";
const DRY = process.env.DRY === "1";
const BASE = "https://www.gitropolis.space";
let t0 = Date.now();
const log = [];
const T = () => (Date.now() - t0) / 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mark = (name) => { log.push({ t: +T().toFixed(2), name }); console.log(T().toFixed(1), name); };

const browser = await chromium.launch({
  headless: false,
  args: ["--window-position=3000,0", "--enable-gpu-rasterization", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});
const ctx = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  recordVideo: DRY ? undefined : { dir: "video", size: { width: 1920, height: 1080 } },
});
const page = await ctx.newPage();
t0 = Date.now();
const vp = () => page.evaluate(() => ({ w: innerWidth, h: innerHeight }));

async function moveTo(x, y, steps = 25) { await page.mouse.move(x, y, { steps }); }
async function drag(x0, y0, x1, y1, steps = 60, ms = 2500) {
  await moveTo(x0, y0, 10); await page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
    await sleep(ms / steps);
  }
  await page.mouse.up();
}
async function zoom(dy, n = 10, ms = 1500) {
  for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy / n); await sleep(ms / n); }
}
const skips = [];
async function goWorld(focus) {
  const a = T();
  await page.goto(`${BASE}/world${focus ? `?focus=${focus}` : ""}`, { waitUntil: "networkidle" });
  await sleep(1500);
  skips.push([+a.toFixed(2), +T().toFixed(2)]);
  await shot(`world-${focus || "wide"}`);
}
async function shot(n) { if (DRY) await page.screenshot({ path: `shot-${n}.png` }); }

await page.goto(BASE, { waitUntil: "networkidle" });
await sleep(1200);
mark("home");
const { w, h } = await vp();
const cx = w / 2, cy = h / 2;
await moveTo(cx, cy, 30); await sleep(2500);

// Enter World
mark("enter-world");
const enter = page.getByRole("link", { name: /Enter World/i }).first();
const box = await enter.boundingBox();
if (box) { await moveTo(box.x + box.width / 2, box.y + box.height / 2, 40); await sleep(400); await enter.click(); }
{ const a = T(); await page.waitForURL(/\/world/, { timeout: 15000 }).catch(() => {}); await page.waitForLoadState("networkidle").catch(() => {}); await sleep(1500); skips.push([+a.toFixed(2), +T().toFixed(2)]); }
await shot("world-first");

mark("orbit");
await drag(cx - 250, cy + 40, cx + 250, cy + 40, 80, 4500);
await shot("orbit-end");
mark("top-view");
await zoom(900, 12, 1800);
await drag(cx, cy - 150, cx, cy + 250, 60, 2500);   // tilt (drag down => look from above)
await sleep(1500);
await shot("top");
mark("low-angle");
await drag(cx, cy + 250, cx, cy - 300, 60, 2500);
await zoom(-1000, 12, 1800);
await sleep(1000);

await shot("low");
for (const u of ["torvalds", "mitchellh", "karpathy"]) {
  mark(`focus-${u}`);
  await goWorld(u);
  if (u !== "karpathy") { await zoom(500, 10, 1200); await shot(`zoomed-${u}`); }
  await drag(cx - 180, cy + 100, cx + 180, cy + 100, 60, 3000);
}

mark("leaderboard");
{ const a = T(); await page.goto(`${BASE}/leaderboard`, { waitUntil: "networkidle" }); await sleep(1200); skips.push([+a.toFixed(2), +T().toFixed(2)]); }
await shot("leaderboard");
await moveTo(cx, cy, 30);
const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const steps = 70;
for (let i = 0; i <= steps; i++) { await page.evaluate((y) => scrollTo(0, y), (total * i) / steps); await sleep(90); }
await sleep(1000);

mark("outro-world");
await goWorld();
await zoom(900, 12, 2000);
await drag(cx - 200, cy, cx + 200, cy, 60, 3500);
mark("end");
fs.writeFileSync("timeline.json", JSON.stringify({ log, skips }, null, 1));
const v = page.video();
await ctx.close();
if (v) console.log("VIDEO", await v.path());
await browser.close();
