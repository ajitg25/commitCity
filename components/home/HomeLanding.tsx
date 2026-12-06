"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Compass,
  GitCommitHorizontal,
  Globe2,
  Layers,
  Loader2,
  Search,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { PendingLinkIcon } from "@/components/navigation/LinkPendingIndicator";
import { Navbar } from "@/components/navigation/Navbar";
import { useNavigationFeedback } from "@/components/navigation/NavigationFeedbackProvider";
import { FaqSection } from "@/components/seo/FaqSection";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { trackDeveloperSearch, trackWorldExploration } from "@/lib/analytics/events";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import { triggerHaptic } from "@/lib/ux/haptics";
import type { DeveloperProfile } from "@/types/developer";

const DynamicCityCanvas = dynamic(
  () =>
    import("@/components/world/CityCanvas").then((mod) => mod.CityCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-gradient-to-b from-sky-950/60 via-[#070d1a] to-[#070d1a]" />
    ),
  }
);

interface HomeLandingProps {
  initialDevelopers: DeveloperProfile[];
}

// Full number below 1M; compact (1.2M) beyond so it fits narrow mobile stat cards.
function formatStat(value: number): string {
  return value >= 1_000_000
    ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)
    : value.toLocaleString("en-US");
}

export function HomeLanding({ initialDevelopers }: HomeLandingProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { startNavigation } = useNavigationFeedback();
  const [username, setUsername] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewInteractive, setPreviewInteractive] = useState(false);

  useEffect(() => {
    setIsSubmitting(false);
  }, [pathname]);

  const previewWorld = useMemo(
    () => generateCityWorld({ cityId: "global", developers: initialDevelopers }),
    [initialDevelopers]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const cleaned = username.trim().replace(/^@/, "");
    const target = cleaned ? getDeveloperYearPath(cleaned) : "/world";

    if (cleaned) {
      trackDeveloperSearch(cleaned, "home_hero");
    } else {
      trackWorldExploration("hero_empty_submit", "home_hero");
    }
    triggerHaptic("medium");
    setIsSubmitting(true);
    startNavigation(target);
    router.push(target);
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#070d1a] text-slate-50">
      {/* Live 3D Global City Background */}
      <div className="fixed inset-0 z-0">
        <DynamicCityCanvas worldData={previewWorld} />
        <div
          className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
            previewInteractive
              ? "bg-gradient-to-t from-[#070d1a]/50 via-transparent to-[#070d1a]/40 opacity-50"
              : "bg-gradient-to-r from-[#070d1a]/92 via-[#070d1a]/75 to-[#070d1a]/40 opacity-100"
          }`}
        />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col pointer-events-none">
        <div className="pointer-events-auto">
          <Navbar activeRoute="home" transparent />
        </div>

        <main className="mx-auto flex min-h-[calc(100vh-3.5rem)] w-full max-w-7xl flex-col justify-center px-4 py-10 sm:px-6">
          {!previewInteractive ? (
            <div className="pointer-events-auto max-w-2xl space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/12 px-3.5 py-1 text-xs font-semibold text-sky-300 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Free 2026 Coding Recap &amp; Persistent 3D Developer City</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
                  GitHub Wrapped 2026
                  <span className="mt-1 block bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-300 bg-clip-text text-3xl text-transparent sm:text-5xl">
                    Your Year in Code, Built Into a City.
                  </span>
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  Gitropolis converts your public 2026 GitHub contributions into
                  a unique virtual tower inside a persistent 3D developer city.
                  Search any GitHub username to discover your 2026 developer
                  recap, see your tower and district, compare with builders
                  worldwide, and share your developer identity — zero login
                  required.
                </p>
              </div>

              {/* Search Bar */}
              <form
                onSubmit={handleSearch}
                className="flex flex-col gap-2.5 rounded-2xl border border-slate-400/20 bg-[#091224]/88 p-2.5 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center"
              >
                <div className="relative flex flex-1 items-center">
                  <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter any GitHub username (e.g. ajitg25, torvalds)"
                    aria-label="GitHub username"
                    className="h-11 w-full rounded-xl bg-slate-900/90 pl-10 pr-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 text-sm font-bold text-slate-950 transition hover:bg-sky-400 disabled:cursor-wait disabled:opacity-80"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {username.trim()
                          ? "Building Tower..."
                          : "Entering World..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>Claim / Find Tower</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/world"
                  onClick={() => trackWorldExploration("explore_world", "home_hero")}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 transition hover:bg-amber-300"
                >
                  <PendingLinkIcon>
                    <Compass className="h-4 w-4" />
                  </PendingLinkIcon>
                  <span>Explore Global World</span>
                </Link>

                <Link
                  href="/world?mode=fly"
                  onClick={() => trackWorldExploration("fly_mode", "home_hero")}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/12 px-4 py-3 text-sm font-semibold text-amber-200 backdrop-blur-md transition hover:bg-amber-400/20"
                >
                  <PendingLinkIcon>
                    <Sparkles className="h-4 w-4 text-amber-300" />
                  </PendingLinkIcon>
                  <span>Fly Through Skyline</span>
                </Link>

                <Link
                  href="/leaderboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-400/25 bg-slate-900/80 px-4 py-3 text-sm font-semibold text-slate-100 backdrop-blur-md transition hover:bg-slate-800"
                >
                  <PendingLinkIcon>
                    <Trophy className="h-4 w-4 text-amber-300" />
                  </PendingLinkIcon>
                  <span>Global Leaderboard</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setPreviewInteractive(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-3 text-sm font-semibold text-sky-200 backdrop-blur-md transition hover:bg-sky-500/20"
                >
                  <Globe2 className="h-4 w-4" />
                  <span>Orbit Background</span>
                </button>
              </div>

              {/* Discovery Links */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <Link
                  href="/github-wrapped-2026"
                  className="rounded-lg border border-slate-400/20 bg-slate-900/75 px-3 py-1.5 transition hover:border-sky-400/40 hover:text-white"
                >
                  GitHub Wrapped 2026 Guide
                </Link>
                <Link
                  href="/developer-wrapped-2026"
                  className="rounded-lg border border-slate-400/20 bg-slate-900/75 px-3 py-1.5 transition hover:border-sky-400/40 hover:text-white"
                >
                  Developer Wrapped 2026
                </Link>
                <Link
                  href="/github-year-in-review"
                  className="rounded-lg border border-slate-400/20 bg-slate-900/75 px-3 py-1.5 transition hover:border-sky-400/40 hover:text-white"
                >
                  2026 Year in Review
                </Link>
                <Link
                  href="/stats"
                  className="rounded-lg border border-slate-400/20 bg-slate-900/75 px-3 py-1.5 transition hover:border-sky-400/40 hover:text-white"
                >
                  City Statistics
                </Link>
                <Link
                  href="/how-it-works"
                  className="rounded-lg border border-slate-400/20 bg-slate-900/75 px-3 py-1.5 transition hover:border-sky-400/40 hover:text-white"
                >
                  How It Works
                </Link>
                <Link
                  href="/data-and-privacy"
                  className="rounded-lg border border-slate-400/20 bg-slate-900/75 px-3 py-1.5 transition hover:border-sky-400/40 hover:text-white"
                >
                  Data &amp; Privacy
                </Link>
              </div>

              {/* Global World Stats */}
              <div className="grid grid-cols-3 gap-2 pt-2 sm:gap-3">
                <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-400/15 bg-[#091224]/82 p-3 backdrop-blur-md sm:p-4">
                  <div className="flex items-center gap-1.5 text-[11px] leading-tight text-slate-400 sm:text-xs">
                    <Users className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    <span>Global Towers</span>
                  </div>
                  <p className="mt-1.5 truncate font-mono text-lg font-bold tabular-nums text-white sm:text-2xl">
                    {formatStat(previewWorld.stats.towerCount)}
                  </p>
                </div>

                <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-400/15 bg-[#091224]/82 p-3 backdrop-blur-md sm:p-4">
                  <div className="flex items-center gap-1.5 text-[11px] leading-tight text-slate-400 sm:text-xs">
                    <GitCommitHorizontal className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>2026 Commits</span>
                  </div>
                  <p
                    className="mt-1.5 truncate font-mono text-lg font-bold tabular-nums text-emerald-300 sm:text-2xl"
                    title={previewWorld.stats.totalCommits.toLocaleString("en-US")}
                  >
                    {formatStat(previewWorld.stats.totalCommits)}
                  </p>
                </div>

                <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-400/15 bg-[#091224]/82 p-3 backdrop-blur-md sm:p-4">
                  <div className="flex items-center gap-1.5 text-[11px] leading-tight text-slate-400 sm:text-xs">
                    <Layers className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>City Rings</span>
                  </div>
                  <p className="mt-1.5 truncate font-mono text-lg font-bold tabular-nums text-amber-300 sm:text-2xl">
                    {previewWorld.stats.ringCount}
                  </p>
                  <p className="truncate text-[11px] text-slate-400 sm:text-xs">
                    {previewWorld.stats.totalPlots.toLocaleString("en-US")} plots
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto self-start rounded-2xl border border-slate-400/25 bg-[#091224]/85 p-4 backdrop-blur-xl">
              <p className="text-xs font-medium text-sky-300">
                Interactive preview mode — drag to orbit, scroll to zoom!
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewInteractive(false)}
                  className="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  Show Menu
                </button>
                <Link
                  href="/world"
                  className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                >
                  Open Full HUD
                </Link>
              </div>
            </div>
          )}
        </main>

        <div className="pointer-events-auto">
          <FaqSection />
        </div>
        <div className="pointer-events-auto z-20 sm:sticky sm:bottom-0">
          <Footer transparent />
        </div>
      </div>
    </div>
  );
}
