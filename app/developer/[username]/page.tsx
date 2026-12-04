import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Code2,
  Compass,
  Flame,
  GitCommitHorizontal,
  Layers,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { getCityConfig } from "@/constants/cities";
import { DISTRICT_SPECS } from "@/constants/districts";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import { getAllMockDevelopers } from "@/lib/data/mockDevelopers";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";

interface DeveloperPageProps {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ city?: string }>;
}

function buildHeatmapWeeks(seedKey: string, totalCommits: number): number[][] {
  const rng = new SeededRandom(hashString(`calendar:${seedKey}`));
  const density = Math.min(0.9, Math.max(0.15, Math.log10(totalCommits + 10) / 4));
  const weeks: number[][] = [];
  for (let w = 0; w < 26; w += 1) {
    const days: number[] = [];
    for (let d = 0; d < 7; d += 1) {
      if (!rng.chance(density)) {
        days.push(0);
      } else {
        days.push(rng.int(1, 4));
      }
    }
    weeks.push(days);
  }
  return weeks;
}

export default async function DeveloperProfilePage({
  params,
  searchParams,
}: DeveloperPageProps) {
  const { username } = await params;
  const query = await searchParams;
  const decodedUsername = decodeURIComponent(username).replace(/^@/, "");
  const preferredCity = getCityConfig(query.city ?? "bengaluru");

  // 1. Check existing mock/curated city residents first
  const allMock = getAllMockDevelopers();
  let matchedDev =
    allMock.find(
      (d) =>
        d.username.toLowerCase() === decodedUsername.toLowerCase() &&
        (!query.city || d.cityId === preferredCity.id)
    ) ??
    allMock.find(
      (d) => d.username.toLowerCase() === decodedUsername.toLowerCase()
    ) ??
    null;

  // 2. Otherwise try public GitHub lookup on the server
  let lookupError: string | null = null;
  if (!matchedDev) {
    const liveResult = await lookupPublicGitHubDeveloper(
      decodedUsername,
      preferredCity.id
    );
    if (liveResult.developer) {
      matchedDev = liveResult.developer;
    } else {
      lookupError = liveResult.error ?? "Developer not found on GitHub.";
    }
  }

  if (!matchedDev) {
    return (
      <div className="min-h-screen bg-[#070d1a] text-slate-100">
        <Navbar activeRoute="developer" />
        <main className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-8 shadow-2xl">
            <h1 className="text-2xl font-bold text-white">
              Tower Not Found for @{decodedUsername}
            </h1>
            <p className="mt-2 text-sm text-slate-400">{lookupError}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/world"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
              >
                <Compass className="h-4 w-4" />
                <span>Explore City World</span>
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-400/25 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back Home</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const cityDevelopers = allMock.filter((d) => d.cityId === matchedDev!.cityId);
  const existsInBase = cityDevelopers.some(
    (d) => d.username.toLowerCase() === matchedDev!.username.toLowerCase()
  );
  const world = generateCityWorld({
    cityId: matchedDev.cityId,
    developers: existsInBase ? cityDevelopers : [...cityDevelopers, matchedDev],
  });

  const tower = world.towers.find(
    (t) => t.developer.username.toLowerCase() === matchedDev!.username.toLowerCase()
  )!;
  const tierInfo = getBuildingTier(matchedDev.publicCommits);

  // Use real 2026 GitHub calendar weeks when available, else illustrative preview for mock residents
  const realWeeks: Array<Array<{ date?: string; count?: number; level: number }>> = [];
  if (matchedDev.calendar && matchedDev.calendar.length > 0) {
    for (let i = 0; i < matchedDev.calendar.length; i += 7) {
      realWeeks.push(
        matchedDev.calendar.slice(i, i + 7).map((d) => ({
          date: d.date,
          count: d.count,
          level: d.level,
        }))
      );
    }
  }
  const heatmap: Array<Array<{ date?: string; count?: number; level: number }>> =
    realWeeks.length > 0
      ? realWeeks
      : buildHeatmapWeeks(matchedDev.username, matchedDev.publicCommits).map((wk) =>
          wk.map((level) => ({ level }))
        );

  const heatColors = [
    "bg-slate-800/80",
    "bg-sky-900",
    "bg-sky-600",
    "bg-sky-400",
    "bg-amber-300",
  ];

  return (
    <div className="min-h-screen bg-[#070d1a] text-slate-100">
      <Navbar activeRoute="developer" />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/world?city=${encodeURIComponent(
              matchedDev.cityId
            )}&focus=${encodeURIComponent(matchedDev.username)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300"
          >
            <Compass className="h-4 w-4" />
            <span>Fly to Tower in {matchedDev.cityName}</span>
          </Link>

          <a
            href={matchedDev.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/25 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
          >
            <span>View on GitHub</span>
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        {/* Hero Card */}
        <section className="overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0b1428] shadow-2xl">
          <div
            className="border-b border-slate-400/15 p-6 sm:p-8"
            style={{
              background: `linear-gradient(135deg, ${tower.primaryColor}28, rgba(11, 20, 40, 0.96))`,
            }}
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={matchedDev.avatarUrl}
                  alt={matchedDev.username}
                  className="h-20 w-20 rounded-2xl border border-white/15 bg-slate-900 object-cover shadow-lg"
                />
                <div>
                  <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
                    {matchedDev.displayName}
                  </h1>
                  <p className="font-mono text-sm text-sky-300">
                    @{matchedDev.username}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold text-slate-950"
                      style={{ backgroundColor: tierInfo.badgeColor }}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      Tier {tower.tier} • {tower.tierName}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                      <MapPin className="h-3.5 w-3.5 text-sky-400" />
                      {matchedDev.cityName}, {matchedDev.country}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-400/20 bg-slate-950/60 px-5 py-3.5 text-right">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Persistent Plot Code
                </span>
                <p className="mt-1 font-mono text-sm font-bold text-amber-300">
                  {tower.plotCode}
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-2xl text-sm text-slate-300">
              {matchedDev.bio}
            </p>
          </div>

          <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4 sm:p-8">
            <div className="rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <GitCommitHorizontal className="h-4 w-4 text-sky-400" />
                <span>
                  {matchedDev.dataQuality === "estimated" && matchedDev.calendar
                    ? "2026 Public Contributions"
                    : "2026 Public Commits"}
                </span>
              </div>
              <p className="mt-2 font-mono text-3xl font-extrabold text-white">
                {matchedDev.publicCommits.toLocaleString()}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Building2 className="h-4 w-4 text-amber-400" />
                <span>Virtual Tower Height</span>
              </div>
              <p className="mt-2 font-mono text-3xl font-extrabold text-amber-300">
                {tower.virtualHeight.toFixed(1)}m
              </p>
              <p className="mt-1 font-mono text-[10px] text-slate-400">
                20 + 12·log10({matchedDev.publicCommits} + 1)
              </p>
            </div>

            <div className="rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Code2 className="h-4 w-4 text-emerald-400" />
                <span>District & Stack</span>
              </div>
              <p className="mt-2 text-lg font-bold text-white">
                {DISTRICT_SPECS[tower.districtType].label}
              </p>
              <p className="mt-1 text-xs text-emerald-300">
                {matchedDev.primaryLanguage} • {matchedDev.topRepo}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Flame className="h-4 w-4 text-orange-400" />
                <span>
                  {matchedDev.calendar ? "2026 Best Streak" : "Estimated Streak"}
                </span>
              </div>
              <p className="mt-2 font-mono text-3xl font-extrabold text-white">
                {matchedDev.streakDays}d
              </p>
            </div>
          </div>

          {/* Data quality disclosure */}
          <div className="border-t border-slate-400/15 px-6 py-4 sm:px-8">
            <div
              className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs ${
                matchedDev.dataQuality === "verified"
                  ? "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/25"
                  : matchedDev.dataQuality === "estimated"
                    ? "bg-amber-500/10 text-amber-200 ring-1 ring-amber-500/25"
                    : "bg-sky-500/10 text-sky-200 ring-1 ring-sky-500/25"
              }`}
            >
              {matchedDev.dataQuality === "verified" ? (
                <ShieldCheck className="h-4 w-4 shrink-0" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0" />
              )}
              <span>
                {matchedDev.dataNote ??
                  (matchedDev.dataQuality === "verified"
                    ? "Verified via server-side GitHub GraphQL contributionsCollection for 2026."
                    : matchedDev.dataQuality === "estimated"
                      ? "2026 public GitHub contribution graph data."
                      : "Sample 2026 city resident profile. Search any real GitHub username in the World Explorer or Home search to inspect live public profiles.")}
              </span>
            </div>
          </div>

          {/* Activity Rhythm */}
          <div className="border-t border-slate-400/15 px-6 py-6 sm:px-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">
                {matchedDev.calendar
                  ? "2026 Public GitHub Contribution Graph"
                  : "2026 Activity Rhythm Preview"}
              </h2>
              <span className="text-[11px] text-slate-400">
                {matchedDev.calendar
                  ? "Live 2026 daily activity"
                  : "Illustrative rhythm for preview"}
              </span>
            </div>
            <div className="flex gap-1 overflow-x-auto pb-1">
              {heatmap.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1">
                  {week.map((cell, dIdx) => (
                    <span
                      key={dIdx}
                      title={
                        cell.date
                          ? `${cell.date}: ${cell.count ?? 0} contributions`
                          : undefined
                      }
                      className={`h-3 w-3 rounded-[3px] ${heatColors[cell.level]}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
