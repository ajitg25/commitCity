import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Code2,
  Compass,
  Crown,
  Flame,
  GitCommitHorizontal,
  Layers,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { ShareTowerActions } from "@/components/developer/ShareTowerActions";
import { Footer } from "@/components/layout/Footer";
import { PendingLinkIcon } from "@/components/navigation/LinkPendingIndicator";
import { Navbar } from "@/components/navigation/Navbar";
import {
  JsonLd,
  createBreadcrumbSchema,
  createProfileSchema,
} from "@/components/seo/JsonLd";
import { DISTRICT_SPECS } from "@/constants/districts";
import { SeededRandom, hashString } from "@/game/core/SeededRandom";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import { getGitropolisRepository } from "@/lib/db/repository";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";

export const dynamic = "force-dynamic";

interface DeveloperPageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: DeveloperPageProps): Promise<Metadata> {
  const { username } = await params;
  const decoded = decodeURIComponent(username).replace(/^@/, "");
  const repo = getGitropolisRepository();
  const dev = await repo.getDeveloperByUsername(decoded);

  const canonicalSlug = encodeURIComponent(dev?.username ?? decoded);
  const profilePath = `/developer/${canonicalSlug}`;
  const displayName = dev?.displayName ?? `@${decoded}`;
  const commitsText = dev
    ? `${dev.publicCommits.toLocaleString()} public 2026 commits`
    : "2026 GitHub tower";
  const ogImage = `/api/og/${canonicalSlug}`;

  return {
    title: `${displayName} (@${dev?.username ?? decoded})`,
    description: `${displayName}'s Gitropolis 2026 tower (${commitsText}). Explore their persistent plot in the Global Metropolis.`,
    alternates: {
      canonical: profilePath,
    },
    openGraph: {
      title: `${displayName} (@${dev?.username ?? decoded}) in Gitropolis`,
      description: `${commitsText} • 2026 Global Developer Metropolis`,
      url: profilePath,
      images: [{ url: ogImage, width: 1200, height: 630 }],
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title: `${displayName} (@${dev?.username ?? decoded}) in Gitropolis`,
      description: `${commitsText} • Claim your 2026 GitHub tower`,
      images: [ogImage],
    },
  };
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
}: DeveloperPageProps) {
  const { username } = await params;
  const decodedUsername = decodeURIComponent(username).replace(/^@/, "");
  const repo = getGitropolisRepository();
  let matchedDev = await repo.getDeveloperByUsername(decodedUsername);
  let lookupError: string | null = null;

  // Fetch & persist real GitHub user if not yet stored or stale (>15m)
  const needsLiveSync =
    !matchedDev ||
    (matchedDev.dataQuality !== "mock" &&
      Date.now() - Date.parse(matchedDev.lastSyncedAt) > 1000 * 60 * 15);

  if (needsLiveSync) {
    const liveResult = await lookupPublicGitHubDeveloper(
      decodedUsername,
      "global"
    );
    if (liveResult.developer) {
      const saved = await repo.upsertDeveloperAndAssignTower(liveResult.developer);
      matchedDev = saved.developer;
    } else if (!matchedDev) {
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
                <span>Explore Global World</span>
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

  const allDevelopers = await repo.listAllDevelopers();
  const world = generateCityWorld({
    cityId: "global",
    developers: allDevelopers,
  });

  const tower = world.towers.find(
    (t) => t.developer.username.toLowerCase() === matchedDev!.username.toLowerCase()
  )!;
  const tierInfo = getBuildingTier(matchedDev.publicCommits);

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

  const profilePath = `/developer/${encodeURIComponent(matchedDev.username)}`;

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#070d1a] text-slate-100">
      <JsonLd
        data={createProfileSchema({
          username: matchedDev.username,
          displayName: matchedDev.displayName,
          description: `${matchedDev.displayName} (@${matchedDev.username}) — ${matchedDev.publicCommits.toLocaleString()} public 2026 commits, ${tower.virtualHeight.toFixed(1)}m Gitropolis tower.`,
          avatarUrl: matchedDev.avatarUrl,
          githubUrl: matchedDev.profileUrl,
          profilePath,
        })}
      />
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Leaderboard", path: "/leaderboard" },
          { name: `@${matchedDev.username}`, path: profilePath },
        ])}
      />
      <Navbar activeRoute="developer" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/world?focus=${encodeURIComponent(matchedDev.username)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 sm:px-4 sm:text-sm"
            >
              <PendingLinkIcon>
                <Compass className="h-4 w-4" />
              </PendingLinkIcon>
              <span>Fly to Tower</span>
            </Link>

            <a
              href={matchedDev.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/25 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-800 sm:px-4 sm:text-sm"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          <ShareTowerActions tower={tower} />
        </div>

        <section className="overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0b1428] shadow-2xl">
          <div
            className="border-b border-slate-400/15 p-4 sm:p-8"
            style={{
              background: `linear-gradient(135deg, ${tower.primaryColor}28, rgba(11, 20, 40, 0.96))`,
            }}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={matchedDev.avatarUrl}
                  alt={matchedDev.username}
                  className="h-16 w-16 shrink-0 rounded-2xl border border-white/15 bg-slate-900 object-cover shadow-lg sm:h-20 sm:w-20"
                />
                <div className="min-w-0">
                  <h1 className="truncate text-xl font-extrabold text-white sm:text-3xl">
                    {matchedDev.displayName}
                  </h1>
                  <p className="truncate font-mono text-xs text-sky-300 sm:text-sm">
                    @{matchedDev.username}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-slate-950 sm:text-xs"
                      style={{ backgroundColor: tierInfo.badgeColor }}
                    >
                      <Layers className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      Tier {tower.tier} • {tower.tierName}
                    </span>
                    {tower.cityRank === 1 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 sm:text-xs">
                        <Crown className="h-3 w-3 text-amber-300 sm:h-3.5 sm:w-3.5" />
                        #1 Gold Crown
                      </span>
                    ) : tower.cityRank === 2 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/50 bg-slate-300/15 px-2.5 py-0.5 text-[11px] font-bold text-slate-100 sm:text-xs">
                        <Crown className="h-3 w-3 text-slate-200 sm:h-3.5 sm:w-3.5" />
                        #2 Silver Crown
                      </span>
                    ) : tower.cityRank === 3 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/50 bg-orange-500/18 px-2.5 py-0.5 text-[11px] font-bold text-orange-200 sm:text-xs">
                        <Crown className="h-3 w-3 text-orange-300 sm:h-3.5 sm:w-3.5" />
                        #3 Bronze Crown
                      </span>
                    ) : tower.isTopTen ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-200 sm:text-xs">
                        <Trophy className="h-3 w-3 text-sky-300 sm:h-3.5 sm:w-3.5" />
                        Top 10 • #{tower.cityRank}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-300 sm:text-xs">
                        City Rank #{tower.cityRank}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300 sm:text-xs">
                      <MapPin className="h-3 w-3 text-sky-400 sm:h-3.5 sm:w-3.5" />
                      {DISTRICT_SPECS[tower.districtType].label} • Ring {tower.ring}
                    </span>
                  </div>
                </div>
              </div>

              <div className="w-full rounded-2xl border border-slate-400/20 bg-slate-950/60 px-4 py-3 text-left sm:w-auto sm:shrink-0 sm:px-5 sm:py-3.5 sm:text-right">
                <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 sm:text-xs">
                  Persistent Plot Code (Ring {tower.ring})
                </span>
                <p className="mt-1 break-all font-mono text-xs font-bold text-amber-300 sm:text-sm">
                  {tower.plotCode}
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              {matchedDev.bio}
            </p>
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:gap-4 sm:p-8 lg:grid-cols-4">
            <div className="min-w-0 rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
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

            <div className="min-w-0 rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Building2 className="h-4 w-4 text-amber-400" />
                <span>Virtual Tower Height</span>
              </div>
              <p className="mt-2 font-mono text-3xl font-extrabold text-amber-300">
                {tower.virtualHeight.toFixed(1)}m
              </p>
              <p className="mt-1 truncate font-mono text-[10px] text-slate-400">
                5 + 7.2·log10({matchedDev.publicCommits} + 1)^1.65
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Code2 className="h-4 w-4 text-emerald-400" />
                <span>District & Latest Repo</span>
              </div>
              <p className="mt-2 truncate text-lg font-bold text-white">
                {DISTRICT_SPECS[tower.districtType].label}
              </p>
              <p className="mt-1 truncate text-xs text-emerald-300">
                {matchedDev.primaryLanguage} • {matchedDev.topRepo}
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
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

          <div className="border-t border-slate-400/15 px-4 py-4 sm:px-8">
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
                      : "Sample 2026 global resident profile persisted in database.")}
              </span>
            </div>
          </div>

          <div className="border-t border-slate-400/15 px-4 py-5 sm:px-8 sm:py-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">
                {matchedDev.calendar
                  ? "2026 GitHub Activity (Public & Private)"
                  : "2026 Activity Rhythm Preview"}
              </h2>
              <span className="text-[11px] text-slate-400">
                {matchedDev.calendar
                  ? matchedDev.dataQuality === "verified"
                    ? "Daily contributions (public + private) • Tower height uses public commits only"
                    : "Public 2026 daily contributions"
                  : "Illustrative rhythm for preview"}
              </span>
            </div>
            <div className="flex w-full max-w-full gap-1 overflow-x-auto pb-1">
              {heatmap.map((week, wIdx) => (
                <div key={wIdx} className="flex shrink-0 flex-col gap-1">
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
          {/* Shareable Tower Card Preview */}
          <div className="border-t border-slate-400/15 px-4 py-5 sm:px-8 sm:py-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-white">
                  Shareable Tower Card (1200×630)
                </h2>
                <p className="text-xs text-slate-400">
                  Preview shown when sharing your Gitropolis profile link on X or downloading as PNG.
                </p>
              </div>
              <ShareTowerActions tower={tower} />
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-400/20 bg-slate-950 shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/og/${encodeURIComponent(matchedDev.username)}`}
                alt={`${matchedDev.username} Gitropolis 2026 share card`}
                className="aspect-[1200/630] w-full object-cover"
              />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
