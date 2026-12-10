import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Compass, Crown, Globe2, Layers, Trophy } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { PendingLinkIcon } from "@/components/navigation/LinkPendingIndicator";
import { Navbar } from "@/components/navigation/Navbar";
import {
  JsonLd,
  createBreadcrumbSchema,
  createSoftwareAppSchema,
} from "@/components/seo/JsonLd";
import { DISTRICT_SPECS } from "@/constants/districts";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getGitropolisRepository } from "@/lib/db/repository";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import { SITE_URL } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

/** Developers who joined within this window get their whole row highlighted. */
const NEW_ARRIVAL_WINDOW_MS = 24 * 60 * 60 * 1000;
/** Newest arrivals ranked below the top 75 are still shown, up to this many. */
const MAX_EXTRA_NEW_ROWS = 25;

function formatJoinedAgo(joinedAt: string | undefined, now: number): string | null {
  if (!joinedAt) return null;
  const ms = now - new Date(joinedAt).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export const metadata: Metadata = {
  title: "2026 Global Leaderboard",
  description:
    "Discover the tallest GitHub developer towers and top 2026 public commit contributors in Gitropolis.",
  alternates: {
    canonical: "/leaderboard",
  },
  openGraph: {
    title: "2026 Global Leaderboard · Gitropolis",
    description:
      "Compare 2026 public GitHub commits, tower heights, and architectural tiers across Gitropolis.",
    url: "/leaderboard",
  },
  twitter: {
    card: "summary_large_image",
    title: "2026 Global Leaderboard · Gitropolis",
    description:
      "Compare 2026 public GitHub commits and tallest developer towers in Gitropolis.",
  },
};

export default async function LeaderboardPage() {
  const repo = getGitropolisRepository();
  const developers = await repo.listAllDevelopers();
  const world = generateCityWorld({ cityId: "global", developers });

  const allRanked = world.towers
    .slice()
    .sort((a, b) => b.developer.publicCommits - a.developer.publicCommits)
    .map((tower, idx) => ({ tower, rank: idx + 1 }));

  const now = Date.now();
  const joinedTime = (t: (typeof allRanked)[number]) =>
    t.tower.developer.joinedAt ? new Date(t.tower.developer.joinedAt).getTime() : 0;
  const newest = allRanked.slice().sort((a, b) => joinedTime(b) - joinedTime(a));
  const latestId = joinedTime(newest[0] ?? allRanked[0]) > 0 ? newest[0].tower.id : null;
  const newIds = new Set(
    newest.filter((t) => now - joinedTime(t) < NEW_ARRIVAL_WINDOW_MS && joinedTime(t) > 0).map((t) => t.tower.id)
  );
  if (latestId) newIds.add(latestId);

  // Top 75 by rank, plus new arrivals ranked lower so they can always be spotted
  const extraNew = newest.filter((t) => t.rank > 75 && newIds.has(t.tower.id)).slice(0, MAX_EXTRA_NEW_ROWS);
  const rankedTowers = [...allRanked.slice(0, 75), ...extraNew.sort((a, b) => a.rank - b.rank)];

  const realCount = developers.filter((d) => d.dataQuality !== "mock").length;
  const tallestHeight = rankedTowers[0]?.tower.virtualHeight ?? 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#070d1a] text-slate-100">
      <JsonLd
        data={createSoftwareAppSchema({
          name: "Gitropolis 2026 Global Leaderboard",
          url: `${SITE_URL}/leaderboard`,
          description:
            "Global ranking of GitHub developer towers by 2026 public commit volume and height.",
        })}
      />
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Leaderboard", path: "/leaderboard" },
        ])}
      />
      <Navbar activeRoute="leaderboard" />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>2026 Global Gitropolis Rankings</span>
            </div>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">
              Global Skyline Leaderboard
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Every searched GitHub developer, persisted in one expanding global
              3D metropolis.
            </p>
          </div>

          <Link
            href="/world"
            className="inline-flex items-center gap-2 self-start rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
          >
            <PendingLinkIcon>
              <Compass className="h-4 w-4" />
            </PendingLinkIcon>
            <span>Explore Global World</span>
          </Link>
        </div>

        {/* Summary Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Globe2 className="h-3.5 w-3.5 text-sky-400" />
              Total Persisted Towers
            </span>
            <p className="mt-2 font-mono text-2xl font-extrabold text-white">
              {world.stats.towerCount.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Building2 className="h-3.5 w-3.5 text-emerald-400" />
              Verified / Synced GitHub Users
            </span>
            <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-300">
              {realCount.toLocaleString()}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Layers className="h-3.5 w-3.5 text-amber-400" />
              Active City Rings
            </span>
            <p className="mt-2 font-mono text-2xl font-extrabold text-amber-300">
              {world.stats.ringCount} ({world.stats.totalPlots} plots)
            </p>
          </div>

          <div className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Trophy className="h-3.5 w-3.5 text-purple-400" />
              Tallest Monument
            </span>
            <p className="mt-2 font-mono text-2xl font-extrabold text-purple-300">
              {tallestHeight.toFixed(1)}m
            </p>
          </div>
        </section>

        {/* Developer Tower Table */}
        <section className="overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0b1428] shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-400/15 bg-slate-900/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Rank</th>
                  <th className="px-4 py-3.5">Developer</th>
                  <th className="px-4 py-3.5">District & Plot</th>
                  <th className="px-4 py-3.5 text-right">2026 Commits</th>
                  <th className="px-4 py-3.5 text-right">Height</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {rankedTowers.map(({ tower, rank }) => {
                  const isLatest = tower.id === latestId;
                  const isNew = newIds.has(tower.id);
                  const joinedAgo = formatJoinedAgo(tower.developer.joinedAt, now);
                  return (
                    <tr
                      key={tower.id}
                      className={`transition hover:bg-slate-800/45 ${
                        isLatest
                          ? "border-l-4 border-emerald-400 bg-emerald-400/[0.16]"
                          : isNew
                            ? "border-l-4 border-emerald-500/50 bg-emerald-500/[0.08]"
                            : rank === 1
                              ? "bg-amber-400/[0.04]"
                              : rank === 2
                                ? "bg-slate-300/[0.03]"
                                : rank === 3
                                  ? "bg-orange-500/[0.03]"
                                  : ""
                      }`}
                    >
                      <td className="px-4 py-3 font-mono text-xs font-bold">
                        {rank === 1 ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-1 text-amber-200">
                            <Crown className="h-3.5 w-3.5 text-amber-300" />
                            <span>#1</span>
                          </span>
                        ) : rank === 2 ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/50 bg-slate-300/15 px-2.5 py-1 text-slate-100">
                            <Crown className="h-3.5 w-3.5 text-slate-200" />
                            <span>#2</span>
                          </span>
                        ) : rank === 3 ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/50 bg-orange-500/18 px-2.5 py-1 text-orange-200">
                            <Crown className="h-3.5 w-3.5 text-orange-300" />
                            <span>#3</span>
                          </span>
                        ) : rank <= 10 ? (
                          <span className="inline-flex items-center rounded-full bg-sky-500/15 px-2 py-0.5 text-sky-300">
                            #{rank}
                          </span>
                        ) : (
                          <span className="text-slate-300">#{rank}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={getDeveloperYearPath(tower.developer.username)}
                          className="flex items-center gap-3 hover:text-sky-300"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={tower.developer.avatarUrl}
                            alt={`${tower.developer.displayName} (@${tower.developer.username}) GitHub avatar`}
                            width={36}
                            height={36}
                            className="h-9 w-9 rounded-xl border border-white/10 bg-slate-900 object-cover"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-white">
                                {tower.developer.displayName}
                              </p>
                              {isNew && (
                                <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-slate-950">
                                  {isLatest ? "Just joined" : "New"}
                                </span>
                              )}
                              {tower.developer.dataQuality !== "mock" && (
                                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                                  {tower.developer.dataQuality}
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-xs text-sky-300">
                              @{tower.developer.username} • {tower.developer.primaryLanguage}
                              {isNew && joinedAgo ? ` • joined ${joinedAgo}` : ""}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-slate-200">
                          {DISTRICT_SPECS[tower.districtType].label} (Ring {tower.ring})
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {tower.plotCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-white">
                        {tower.developer.publicCommits.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-amber-300">
                        {tower.virtualHeight.toFixed(1)}m
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/world?focus=${encodeURIComponent(
                            tower.developer.username
                          )}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25"
                        >
                          <PendingLinkIcon className="h-3.5 w-3.5 shrink-0 animate-spin">
                            <Compass className="h-3.5 w-3.5" />
                          </PendingLinkIcon>
                          <span>Fly</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
