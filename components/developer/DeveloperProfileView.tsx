import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  Code2,
  Compass,
  Crown,
  Flame,
  GitCommitHorizontal,
  Layers,
  MapPin,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { TowerGuestbook } from "@/components/chat/TowerGuestbook";
import { ProfileAnalyticsTracker } from "@/components/developer/ProfileAnalyticsTracker";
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
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import type { ChatMessage } from "@/lib/chat/rules";
import type { DeveloperProfile, TowerData } from "@/types/developer";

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

const HEAT_COLORS = [
  "bg-slate-800/80",
  "bg-sky-900",
  "bg-sky-600",
  "bg-sky-400",
  "bg-amber-300",
] as const;

interface DeveloperProfileViewProps {
  developer: DeveloperProfile;
  tower: TowerData;
  guestbookMessages?: ChatMessage[];
}

export function DeveloperProfileView({
  developer,
  tower,
  guestbookMessages = [],
}: DeveloperProfileViewProps) {
  const tierInfo = getBuildingTier(developer.publicCommits);

  const realWeeks: Array<Array<{ date?: string; count?: number; level: number }>> = [];
  if (developer.calendar && developer.calendar.length > 0) {
    for (let i = 0; i < developer.calendar.length; i += 7) {
      realWeeks.push(
        developer.calendar.slice(i, i + 7).map((d) => ({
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
      : buildHeatmapWeeks(developer.username, developer.publicCommits).map((wk) =>
          wk.map((level) => ({ level }))
        );

  const profilePath = getDeveloperYearPath(developer.username);

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#070d1a] text-slate-100">
      <JsonLd
        data={createProfileSchema({
          username: developer.username,
          displayName: developer.displayName,
          description: `${developer.displayName} (@${developer.username}) — ${developer.publicCommits.toLocaleString()} public 2026 commits, ${tower.virtualHeight.toFixed(1)}m Gitropolis tower.`,
          avatarUrl: developer.avatarUrl,
          githubUrl: developer.profileUrl,
          profilePath,
          guestbookNotes: guestbookMessages.length,
        })}
      />
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Leaderboard", path: "/leaderboard" },
          { name: `@${developer.username} (2026)`, path: profilePath },
        ])}
      />
      <ProfileAnalyticsTracker
        username={developer.username}
        publicCommits={developer.publicCommits}
        tier={tower.tier}
        dataQuality={developer.dataQuality}
      />
      <Navbar activeRoute="developer" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-6 sm:px-6 sm:py-8">
        <TowerGuestbook
          username={developer.username}
          initialMessages={guestbookMessages}
        />

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/world?focus=${encodeURIComponent(developer.username)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 sm:px-4 sm:text-sm"
            >
              <PendingLinkIcon>
                <Compass className="h-4 w-4" />
              </PendingLinkIcon>
              <span>Fly to Tower in 3D</span>
            </Link>

            <a
              href={developer.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/25 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-800 sm:px-4 sm:text-sm"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>

            <Link
              href="/stats"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/25 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 sm:text-sm"
            >
              <BarChart3 className="h-4 w-4 text-sky-400" />
              <span>City Stats</span>
            </Link>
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
                  src={developer.avatarUrl}
                  alt={`${developer.displayName} (@${developer.username}) GitHub avatar`}
                  width={80}
                  height={80}
                  className="h-16 w-16 shrink-0 rounded-2xl border border-white/15 bg-slate-900 object-cover shadow-lg sm:h-20 sm:w-20"
                />
                <div className="min-w-0">
                  <h1 className="text-balance break-words text-xl font-extrabold leading-tight text-white sm:text-3xl">
                    {developer.displayName} — 2026 GitHub Wrapped
                  </h1>
                  <p className="truncate font-mono text-xs text-sky-300 sm:text-sm">
                    @{developer.username}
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
              {developer.bio}
            </p>
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:gap-4 sm:p-8 lg:grid-cols-4">
            <div className="min-w-0 rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <GitCommitHorizontal className="h-4 w-4 text-sky-400" />
                <span>
                  {developer.dataQuality === "estimated" && developer.calendar
                    ? "2026 Public Contributions"
                    : "2026 Public Commits"}
                </span>
              </div>
              <p className="mt-2 font-mono text-3xl font-extrabold text-white">
                {developer.publicCommits.toLocaleString()}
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
                5 + 7.2·log10({developer.publicCommits} + 1)^1.65
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Code2 className="h-4 w-4 text-emerald-400" />
                <span>District &amp; Latest Repo</span>
              </div>
              <p className="mt-2 truncate text-lg font-bold text-white">
                {DISTRICT_SPECS[tower.districtType].label}
              </p>
              <p className="mt-1 truncate text-xs text-emerald-300">
                {developer.primaryLanguage} • {developer.topRepo}
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-400/15 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Flame className="h-4 w-4 text-orange-400" />
                <span>
                  {developer.calendar ? "2026 Best Streak" : "Estimated Streak"}
                </span>
              </div>
              <p className="mt-2 font-mono text-3xl font-extrabold text-white">
                {developer.streakDays}d
              </p>
            </div>
          </div>

          <div className="border-t border-slate-400/15 px-4 py-4 sm:px-8">
            <div
              className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs ${
                developer.dataQuality === "verified"
                  ? "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/25"
                  : "bg-sky-500/10 text-sky-200 ring-1 ring-sky-500/25"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>
                {developer.dataQuality === "verified"
                  ? "Verified via server-side GitHub GraphQL contributionsCollection for 2026 (public commits only)."
                  : developer.dataQuality === "estimated"
                    ? "2026 public GitHub activity data."
                    : "2026 profile data is not verified."}
              </span>
            </div>
          </div>

          <div className="border-t border-slate-400/15 px-4 py-5 sm:px-8 sm:py-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">
                {developer.calendar
                  ? "2026 GitHub Activity Heatmap"
                  : "2026 Activity Rhythm Preview"}
              </h2>
              <span className="text-[11px] text-slate-400">
                {developer.calendar
                  ? developer.dataQuality === "verified"
                    ? "Daily activity • Tower height uses public commits only"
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
                      className={`h-3 w-3 rounded-[3px] ${HEAT_COLORS[cell.level]}`}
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
                  Shareable Tower Card
                </h2>
                <p className="text-xs text-slate-400">
                  Preview shown when sharing your Gitropolis 2026 profile link on X or downloading as PNG.
                </p>
              </div>
              <ShareTowerActions tower={tower} />
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-400/20 bg-slate-950 shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/og/${encodeURIComponent(developer.username)}`}
                alt={`${developer.displayName} (@${developer.username}) Gitropolis 2026 share card showing ${tower.virtualHeight.toFixed(1)}m tower`}
                width={1200}
                height={630}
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
