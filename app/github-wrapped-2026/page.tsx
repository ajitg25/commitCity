import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  Compass,
  Download,
  LockOpen,
  Share2,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { PendingLinkIcon } from "@/components/navigation/LinkPendingIndicator";
import { Navbar } from "@/components/navigation/Navbar";
import { WrappedLookupForm } from "@/components/search/WrappedLookupForm";
import { FaqSection } from "@/components/seo/FaqSection";
import {
  JsonLd,
  createBreadcrumbSchema,
  createFaqSchema,
  createHowToSchema,
  createSoftwareAppSchema,
} from "@/components/seo/JsonLd";
import { BUILDING_TIERS } from "@/lib/calculations/buildingTier";
import { calculateVirtualTowerHeight } from "@/lib/calculations/towerHeight";
import { getGitropolisRepository } from "@/lib/db/repository";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import { SITE_URL } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Free 2026 GitHub Wrapped Generator (No Login Required)",
  description:
    "Generate your free 2026 GitHub Wrapped with no OAuth login. Turn public commits into a 3D skyscraper, fly the city skyline, and download your X card.",
  alternates: {
    canonical: "/github-wrapped-2026",
  },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: "Free 2026 GitHub Wrapped Generator · Gitropolis",
    description:
      "Turn your 2026 public GitHub commits into a persistent 3D tower and downloadable 1200x630 X share card — no login required.",
    url: "/github-wrapped-2026",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free 2026 GitHub Wrapped Generator · Gitropolis",
    description:
      "Get your 2026 GitHub Wrapped 3D tower and shareable X card in seconds with zero OAuth.",
  },
};

export default async function GitHubWrapped2026Page() {
  const developers = await getGitropolisRepository().listAllDevelopers();
  const realSynced = developers
    .filter((d) => d.dataQuality !== "mock")
    .slice(0, 6);
  const featured =
    realSynced.length > 0 ? realSynced : developers.slice(0, 6);

  return (
    <div className="flex min-h-screen flex-col bg-[#070d1a] text-slate-100">
      <JsonLd
        data={createSoftwareAppSchema({
          name: "Gitropolis — Free 2026 GitHub Wrapped Generator",
          url: `${SITE_URL}/github-wrapped-2026`,
          description:
            "Free 2026 GitHub Wrapped tool turning public GitHub commits into a 3D skyscraper and shareable X card with no OAuth login required.",
        })}
      />
      <JsonLd data={createHowToSchema()} />
      <JsonLd data={createFaqSchema()} />
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "2026 GitHub Wrapped", path: "/github-wrapped-2026" },
        ])}
      />

      <Navbar activeRoute="wrap" />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-10 sm:px-6">
        {/* Hero */}
        <section className="mx-auto max-w-3xl space-y-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/12 px-3.5 py-1 text-xs font-semibold text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Free 2026 GitHub Wrapped • No OAuth Login Required</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Your 2026 GitHub Wrapped,{" "}
            <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-300 bg-clip-text text-transparent">
              Built as a 3D Skyscraper.
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-300">
            Unlike static summary graphics, Gitropolis turns your 2026 public
            GitHub commits into a permanent building inside a shared global 3D
            metropolis — complete with a downloadable 1200×630 PNG card ready
            for X.
          </p>

          <div className="mx-auto max-w-xl text-left">
            <WrappedLookupForm />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/world"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-sky-400 sm:text-sm"
            >
              <PendingLinkIcon>
                <Compass className="h-4 w-4" />
              </PendingLinkIcon>
              <span>Explore 3D City</span>
            </Link>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-400/25 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-800 sm:text-sm"
            >
              <PendingLinkIcon>
                <Trophy className="h-4 w-4 text-amber-300" />
              </PendingLinkIcon>
              <span>View 2026 Leaderboard</span>
            </Link>
          </div>
        </section>

        {/* Why Gitropolis */}
        <section className="grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
            <LockOpen className="h-5 w-5 text-emerald-400" />
            <h2 className="mt-3 text-base font-bold text-white">
              Zero Login or OAuth Permissions
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Never grant write access to private repositories. Enter any public
              GitHub username and get your 2026 wrap immediately.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
            <Building2 className="h-5 w-5 text-sky-400" />
            <h2 className="mt-3 text-base font-bold text-white">
              Real 3D Tower & Persistent Plot
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Every developer receives a permanent plot in our expanding global
              Three.js city. As your commits grow, your tower rises in-place.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
            <div className="flex items-center gap-2 text-amber-300">
              <Share2 className="h-5 w-5" />
              <Download className="h-4 w-4" />
            </div>
            <h2 className="mt-3 text-base font-bold text-white">
              Instant X Share Card
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Post directly to X with native mobile image sharing, one-click
              clipboard PNG copy, or direct PNG download.
            </p>
          </article>
        </section>

        {/* Architectural Tier Specs Table (Structured for users & AI search engines) */}
        <section className="overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6 shadow-2xl sm:p-8">
          <div className="mb-4">
            <h2 className="text-xl font-extrabold text-white">
              2026 Tower Height Formula & Architectural Tiers
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Tower height uses{" "}
              <code className="rounded bg-slate-900 px-1.5 py-0.5 text-sky-300">
                H = 5 + 7.2 × (log10(commits + 1) ^ 1.65)
              </code>{" "}
              from verified 2026 public commits only.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-400/15 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Tier</th>
                  <th className="py-3 pr-4">Architecture Style</th>
                  <th className="py-3 pr-4">2026 Public Commits</th>
                  <th className="py-3 pr-4">Base Height</th>
                  <th className="py-3">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {BUILDING_TIERS.map((tier) => (
                  <tr key={tier.tier}>
                    <td className="py-3 pr-4 font-mono font-bold text-white">
                      Tier {tier.tier}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-sky-300">
                      {tier.name}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-200">
                      {tier.minCommits.toLocaleString()}+
                    </td>
                    <td className="py-3 pr-4 font-mono text-amber-300">
                      {calculateVirtualTowerHeight(tier.minCommits).toFixed(1)}m+
                    </td>
                    <td className="py-3 text-slate-300">{tier.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Live Featured Profiles for Crawlability */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-white">
            Featured 2026 Developer Towers
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((dev) => (
              <Link
                key={dev.id}
                href={getDeveloperYearPath(dev.username)}
                className="flex items-center justify-between rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4 transition hover:border-sky-400/40 hover:bg-[#0f1b35]"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">
                    {dev.displayName}
                  </p>
                  <p className="truncate font-mono text-xs text-sky-300">
                    @{dev.username}
                  </p>
                </div>
                <div className="ml-3 text-right">
                  <span className="block font-mono text-sm font-bold text-amber-300">
                    {dev.publicCommits.toLocaleString()}
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    {calculateVirtualTowerHeight(dev.publicCommits).toFixed(1)}m
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Companion SEO & Methodology Guides */}
        <section className="grid gap-3 border-t border-slate-400/15 pt-8 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/developer-wrapped-2026"
            className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4 transition hover:border-sky-400/40"
          >
            <p className="font-bold text-white">Developer Wrapped 2026</p>
            <p className="mt-1 text-xs text-slate-400">
              Compare towers, monuments &amp; four city districts.
            </p>
          </Link>
          <Link
            href="/github-year-in-review"
            className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4 transition hover:border-sky-400/40"
          >
            <p className="font-bold text-white">GitHub Year in Review</p>
            <p className="mt-1 text-xs text-slate-400">
              2026 coding recap, heatmaps &amp; streak insights.
            </p>
          </Link>
          <Link
            href="/stats"
            className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4 transition hover:border-sky-400/40"
          >
            <p className="font-bold text-white">2026 City Statistics</p>
            <p className="mt-1 text-xs text-slate-400">
              Live database telemetry, languages &amp; districts.
            </p>
          </Link>
          <Link
            href="/how-it-works"
            className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4 transition hover:border-sky-400/40"
          >
            <p className="font-bold text-white">How It Works &amp; Privacy</p>
            <p className="mt-1 text-xs text-slate-400">
              Height formula, persistent plots &amp; zero-OAuth policy.
            </p>
          </Link>
        </section>
      </main>

      <FaqSection />
      <Footer />
    </div>
  );
}
