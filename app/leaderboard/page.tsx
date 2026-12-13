import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Building2,
  Compass,
  Crown,
  Globe2,
  Layers,
  Search,
  Trophy,
  X,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { PendingLinkIcon } from "@/components/navigation/LinkPendingIndicator";
import { Navbar } from "@/components/navigation/Navbar";
import { WrappedLookupForm } from "@/components/search/WrappedLookupForm";
import { LatestNotes } from "@/components/chat/LatestNotes";
import {
  getGuestbookNoteCounts,
  listLatestGuestbookNotes,
} from "@/lib/chat/store";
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

/** The latest arrival, plus anyone who joined within this window, is highlighted. */
const NEW_MEMBER_WINDOW_MS = 60 * 60 * 1000;
/** Rows shown on each leaderboard page. */
const PAGE_SIZE = 25;

interface LeaderboardPageProps {
  searchParams: Promise<{ page?: string; q?: string }>;
}

/** Search text from ?q=, trimmed, without a leading @, capped at 40 chars. */
function parseQuery(raw: string | undefined): string {
  return (raw ?? "").trim().replace(/^@/, "").slice(0, 40);
}

function parsePage(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

function pageHref(page: number, q = ""): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/leaderboard?${qs}` : "/leaderboard";
}

function formatJoinedAgo(
  joinedAt: string | undefined,
  now: number,
): string | null {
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

export async function generateMetadata({
  searchParams,
}: LeaderboardPageProps): Promise<Metadata> {
  const params = await searchParams;
  const page = parsePage(params.page);
  const q = parseQuery(params.q);
  const base =
    page > 1
      ? `2026 Global Leaderboard – Page ${page}`
      : "2026 Global Leaderboard";
  return {
    title: base,
    description:
      "Discover the tallest 2026 GitHub developer towers, compare public commit counts, architectural tiers, and city ranks on the Gitropolis leaderboard.",
    alternates: {
      canonical: q ? "/leaderboard" : pageHref(page),
    },
    // Search results are for people, not for the index.
    ...(q ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      siteName: "Gitropolis",
      title: `${base} · Gitropolis`,
      description:
        "Compare 2026 public GitHub commits, tower heights, and architectural tiers across Gitropolis.",
      url: pageHref(page),
    },
    twitter: {
      card: "summary_large_image",
      title: "2026 Global Leaderboard · Gitropolis",
      description:
        "Compare 2026 public GitHub commits and tallest developer towers in Gitropolis.",
    },
  };
}

export default async function LeaderboardPage({
  searchParams,
}: LeaderboardPageProps) {
  const params = await searchParams;
  const requestedPage = parsePage(params.page);
  const q = parseQuery(params.q);
  const repo = getGitropolisRepository();
  const [developers, latestNotes, noteCounts] = await Promise.all([
    repo.listAllDevelopers(),
    listLatestGuestbookNotes(12),
    getGuestbookNoteCounts(),
  ]);
  const ownerNames = Object.fromEntries(
    developers.map((d) => [d.username.toLowerCase(), d.username]),
  );
  const world = generateCityWorld({ cityId: "global", developers });

  const allRanked = world.towers
    .slice()
    .sort((a, b) => b.developer.publicCommits - a.developer.publicCommits)
    .map((tower, idx) => ({ tower, rank: idx + 1 }));

  const now = Date.now();
  const joinedTime = (t: (typeof allRanked)[number]) =>
    t.tower.developer.joinedAt
      ? new Date(t.tower.developer.joinedAt).getTime()
      : 0;
  // Always the single latest arrival, plus everyone who joined in the last hour
  const latest = allRanked.reduce<(typeof allRanked)[number] | null>(
    (best, t) => (joinedTime(t) > (best ? joinedTime(best) : 0) ? t : best),
    null,
  );
  const newIds = new Set(
    allRanked
      .filter(
        (t) => joinedTime(t) > 0 && now - joinedTime(t) < NEW_MEMBER_WINDOW_MS,
      )
      .map((t) => t.tower.id),
  );
  if (latest && joinedTime(latest) > 0) newIds.add(latest.tower.id);

  // Newest arrivals, shown in a strip above the table so nobody has to page
  // through the leaderboard to spot who just joined.
  const latestArrivals = allRanked
    .filter((t) => joinedTime(t) > 0)
    .sort((a, b) => joinedTime(b) - joinedTime(a))
    .slice(0, 12);

  // Search keeps each developer's real city rank.
  const needle = q.toLowerCase();
  const listed = needle
    ? allRanked.filter(
        ({ tower }) =>
          tower.developer.username.toLowerCase().includes(needle) ||
          tower.developer.displayName.toLowerCase().includes(needle),
      )
    : allRanked;

  const totalPages = Math.max(1, Math.ceil(listed.length / PAGE_SIZE));
  if (requestedPage > totalPages) redirect(pageHref(totalPages, q));
  const currentPage = requestedPage;
  const rankedTowers = listed.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const realCount = developers.filter((d) => d.dataQuality !== "mock").length;
  const tallestHeight = allRanked[0]?.tower.virtualHeight ?? 0;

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
              Every GitHub developer who has been searched, together in one
              growing 3D city.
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
              Total Towers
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

        {/* Latest arrivals strip */}
        {latestArrivals.length > 0 && (
          <section
            aria-labelledby="latest-arrivals-heading"
            className="space-y-3"
          >
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <h2
                id="latest-arrivals-heading"
                className="text-xs font-bold uppercase tracking-widest text-emerald-300"
              >
                Latest arrivals
              </h2>
              <span className="text-xs text-slate-500">
                · newest developers in the city
              </span>
            </div>
            <div className="cc-marquee group relative overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0b1428]/80 py-3 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
              <ul className="cc-marquee-track flex w-max gap-3 px-3 group-hover:[animation-play-state:paused]">
                {[...latestArrivals, ...latestArrivals].map(
                  ({ tower, rank }, i) => {
                    const ago = formatJoinedAgo(tower.developer.joinedAt, now);
                    return (
                      <li
                        key={`${tower.id}-${i}`}
                        aria-hidden={i >= latestArrivals.length}
                      >
                        <Link
                          href={getDeveloperYearPath(tower.developer.username)}
                          tabIndex={i >= latestArrivals.length ? -1 : undefined}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 transition hover:border-sky-400/50 hover:bg-slate-800/60 ${
                            newIds.has(tower.id)
                              ? "border-emerald-400/50 bg-emerald-400/10"
                              : "border-slate-400/15 bg-slate-900/60"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={tower.developer.avatarUrl}
                            alt=""
                            width={28}
                            height={28}
                            loading="lazy"
                            className="h-7 w-7 rounded-lg border border-white/10"
                          />
                          <span className="whitespace-nowrap">
                            <span className="block font-mono text-xs font-semibold text-sky-300">
                              @{tower.developer.username}
                            </span>
                            <span className="block text-[10px] text-slate-400">
                              #{rank} ·{" "}
                              {tower.developer.publicCommits.toLocaleString()}{" "}
                              commits
                              {ago ? ` · ${ago}` : ""}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  },
                )}
              </ul>
            </div>
          </section>
        )}

        <LatestNotes notes={latestNotes} ownerNames={ownerNames} now={now} />

        {/* Search */}
        <section aria-label="Search the leaderboard" className="space-y-3">
          <form
            action="/leaderboard"
            method="get"
            role="search"
            className="flex items-center gap-2 rounded-2xl border border-slate-400/20 bg-[#0b1428] p-2"
          >
            <label htmlFor="leaderboard-search" className="sr-only">
              Search developers by name or GitHub username
            </label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="leaderboard-search"
                name="q"
                type="search"
                defaultValue={q}
                maxLength={40}
                autoComplete="off"
                placeholder="Search by name or @username…"
                className="h-11 w-full rounded-xl bg-slate-900/90 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
              />
            </div>
            <button
              type="submit"
              className="h-11 rounded-xl bg-amber-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
            >
              Search
            </button>
          </form>
          {q && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
              <span>
                {listed.length === 0
                  ? "No developers in the city match"
                  : listed.length === 1
                    ? "1 developer matches"
                    : `${listed.length} developers match`}{" "}
                <span className="font-mono text-sky-300">
                  &ldquo;{q}&rdquo;
                </span>
              </span>
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1 rounded-full border border-slate-400/25 px-2.5 py-1 text-xs text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-3 w-3" />
                Clear
              </Link>
            </div>
          )}
          {q && listed.length === 0 && (
            <div className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
              <p className="mb-3 text-sm text-slate-300">
                Not in Gitropolis yet? Look them up on GitHub and their tower
                gets built:
              </p>
              <WrappedLookupForm
                placeholder={`GitHub username, e.g. ${q}`}
                buttonLabel="Build Tower"
                source="leaderboard_search_empty"
              />
            </div>
          )}
        </section>

        {/* Developer Tower Table */}
        <section
          className={`overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0b1428] shadow-2xl ${
            listed.length === 0 ? "hidden" : ""
          }`}
        >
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
                  const isNew = newIds.has(tower.id);
                  const joinedAgo = formatJoinedAgo(
                    tower.developer.joinedAt,
                    now,
                  );
                  return (
                    <tr
                      key={tower.id}
                      className={`transition hover:bg-slate-800/45 ${
                        isNew
                          ? "border-l-4 border-emerald-400 bg-emerald-400/[0.16]"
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
                                  New member
                                </span>
                              )}
                              {tower.developer.dataQuality !== "mock" && (
                                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                                  {tower.developer.dataQuality}
                                </span>
                              )}
                              {(noteCounts[
                                tower.developer.username.toLowerCase()
                              ] ?? 0) > 0 && (
                                <span
                                  title="Guestbook notes"
                                  className="rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
                                >
                                  📖{" "}
                                  {
                                    noteCounts[
                                      tower.developer.username.toLowerCase()
                                    ]
                                  }
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-xs text-sky-300">
                              @{tower.developer.username} •{" "}
                              {tower.developer.primaryLanguage}
                              {isNew && joinedAgo
                                ? ` • joined ${joinedAgo}`
                                : ""}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-slate-200">
                          {DISTRICT_SPECS[tower.districtType].label} (Ring{" "}
                          {tower.ring})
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
                            tower.developer.username,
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

        {totalPages > 1 && (
          <nav
            aria-label="Leaderboard pages"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            {currentPage > 1 && (
              <Link
                href={pageHref(currentPage - 1, q)}
                className="rounded-lg border border-slate-400/20 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
              >
                ← Prev
              </Link>
            )}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <Link
                key={page}
                href={pageHref(page, q)}
                aria-current={page === currentPage ? "page" : undefined}
                className={`min-w-9 rounded-lg px-3 py-1.5 text-center font-mono text-xs font-bold transition ${
                  page === currentPage
                    ? "bg-amber-400 text-slate-950"
                    : "border border-slate-400/20 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {page}
              </Link>
            ))}
            {currentPage < totalPages && (
              <Link
                href={pageHref(currentPage + 1, q)}
                className="rounded-lg border border-slate-400/20 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800"
              >
                Next →
              </Link>
            )}
            <span className="w-full text-center text-xs text-slate-500">
              {q ? "Showing results" : "Showing ranks"}{" "}
              {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, listed.length)} of{" "}
              {listed.length}
            </span>
          </nav>
        )}
      </main>
      <Footer />
    </div>
  );
}
