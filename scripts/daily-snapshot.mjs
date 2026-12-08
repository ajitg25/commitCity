#!/usr/bin/env node
// Writes data/snapshots/YYYY-MM-DD.json (+ latest.json): headcount and leaderboard from Supabase.
// Read-only: the developers table has a public-read RLS policy, so the publishable (anon) key is enough.
// Env: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or SUPABASE_SECRET_KEY).
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT_DIR = path.join(process.cwd(), "data", "snapshots");
const TOP_N = Number(process.env.SNAPSHOT_TOP_N ?? 100);
const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or a Supabase key");
  process.exit(1);
}

async function fetchAll() {
  const cols = "github_username,display_name,public_commits,streak_days,primary_language,data_quality,created_at";
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const res = await fetch(
      `${url}/rest/v1/developers?select=${cols}&order=public_commits.desc,created_at.asc,github_username.asc&limit=1000&offset=${offset}`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
    const page = await res.json();
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

const today = process.env.SNAPSHOT_DATE ?? new Date().toISOString().slice(0, 10);
const rows = await fetchAll();
const ranked = rows
  .filter((r) => r.data_quality !== "mock")
  .map((r, i) => ({
    rank: i + 1,
    username: r.github_username,
    name: r.display_name,
    commits: r.public_commits,
    streak: r.streak_days,
    language: r.primary_language,
    quality: r.data_quality,
  }));

await mkdir(OUT_DIR, { recursive: true });
const files = (await readdir(OUT_DIR)).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
const prevFile = files.filter((f) => f < `${today}.json`).pop();
const prev = prevFile ? JSON.parse(await readFile(path.join(OUT_DIR, prevFile), "utf8")) : null;
const day = files.filter((f) => f < `${today}.json`).length + 1;

const prevRank = new Map((prev?.leaderboard ?? []).map((e) => [e.username, e.rank]));
const prevNames = new Set(prev?.usernames ?? []);
const joined = prev ? ranked.filter((r) => !prevNames.has(r.username)).map((r) => r.username) : [];
const movers = prev
  ? ranked
      .slice(0, TOP_N)
      .filter((r) => prevRank.has(r.username) && prevRank.get(r.username) !== r.rank)
      .map((r) => ({ username: r.username, from: prevRank.get(r.username), to: r.rank }))
  : [];

const snapshot = {
  date: today,
  day,
  totals: {
    developers: ranked.length,
    totalCommits: ranked.reduce((s, r) => s + r.commits, 0),
    byQuality: ranked.reduce((m, r) => ((m[r.quality] = (m[r.quality] ?? 0) + 1), m), {}),
    zeroCommit: ranked.filter((r) => r.commits === 0).length,
  },
  changes: prev
    ? { since: prev.date, newDevelopers: joined.length, joined: joined.slice(0, 50), rankMoves: movers }
    : null,
  leaderboard: ranked.slice(0, TOP_N),
  usernames: ranked.map((r) => r.username), // full roster, used for tomorrow's "joined" diff
};

const json = JSON.stringify(snapshot, null, 2) + "\n";
await writeFile(path.join(OUT_DIR, `${today}.json`), json);
await writeFile(path.join(OUT_DIR, "latest.json"), json);
console.log(`Day ${day} (${today}): ${snapshot.totals.developers} developers, top: ${ranked[0]?.username ?? "n/a"}`);
