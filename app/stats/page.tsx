import type { Metadata } from "next";
import Link from "next/link";
import {
  BarChart3,
  Building2,
  Code2,
  Compass,
  GitCommitHorizontal,
  Layers,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/navigation/Navbar";
import { WrappedLookupForm } from "@/components/search/WrappedLookupForm";
import {
  JsonLd,
  createBreadcrumbSchema,
  createFaqSchema,
  createSoftwareAppSchema,
} from "@/components/seo/JsonLd";
import { PageFaq } from "@/components/seo/PageFaq";
import { getGitropolisRepository } from "@/lib/db/repository";
import { computeCityAggregateStats } from "@/lib/seo/cityStats";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import { STATS_FAQ_ITEMS } from "@/lib/seo/page-faq-data";
import { SITE_URL } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "2026 Developer City Stats & Public Commit Report",
  description:
    "Live 2026 Gitropolis report: total developer towers, verified public GitHub commits, top programming languages, active city districts, and monuments.",
  alternates: {
    canonical: "/stats",
  },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: "2026 Developer City Statistics · Gitropolis",
    description:
      "Real database-backed 2026 GitHub developer telemetry: towers built, public commits recorded, leading programming languages and active city districts.",
    url: "/stats",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "2026 Developer City Statistics · Gitropolis",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "2026 Developer City Statistics · Gitropolis",
    description:
      "Explore aggregate 2026 GitHub developer statistics, popular languages and tallest towers in Gitropolis.",
    images: ["/opengraph-image"],
  },
};

export default async function CityStatsPage() {
  const developers = await getGitropolisRepository().listAllDevelopers();
  const stats = computeCityAggregateStats(developers);

  return (
    <div className="flex min-h-screen flex-col bg-[#070d1a] text-slate-100">
      <JsonLd
        data={createSoftwareAppSchema({
          name: "Gitropolis — 2026 Developer City Statistics",
          url: `${SITE_URL}/stats`,
          description:
            "Publicly crawlable aggregate statistics report from the Gitropolis 2026 developer database.",
        })}
      />
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "2026 City Statistics", path: "/stats" },
        ])}
      />
      <JsonLd data={createFaqSchema(STATS_FAQ_ITEMS)} />
      <Navbar activeRoute="stats" />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-10 px-4 py-10 sm:px-6">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Live 2026 Developer City Report</span>
            </div>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              2026 Gitropolis Global Statistics
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Real-time aggregate metrics computed directly from the
              developers, plots and towers inside Gitropolis. Every tower belongs
              to a real GitHub profile that someone searched.
            </p>
          </div>

          <div className="w-full max-w-md">
            <WrappedLookupForm
              placeholder="Add or find a GitHub username..."
              buttonLabel="Claim Plot"
              source="stats_page"
            />
          </div>
        </header>

        {/* Core Aggregate KPI Grid (100% DB-backed) */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Users className="h-4 w-4 text-sky-400" />
              Developers in Gitropolis
            </span>
            <p className="mt-2 font-mono text-3xl font-extrabold text-white">
              {stats.totalDevelopers.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Real GitHub profiles searched on Gitropolis
            </p>
          </div>

          <div className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Building2 className="h-4 w-4 text-amber-400" />
              3D Towers in the City
            </span>
            <p className="mt-2 font-mono text-3xl font-extrabold text-amber-300">
              {stats.totalTowers.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {stats.ringCount} active concentric rings ({stats.totalPlots} total plots)
            </p>
          </div>

          <div className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <GitCommitHorizontal className="h-4 w-4 text-emerald-400" />
              Total 2026 Commits Represented
            </span>
            <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-300">
              {stats.totalPublicCommits.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {stats.verifiedPublicCommits.toLocaleString()} from live synced GitHub users
            </p>
          </div>

          <div className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Trophy className="h-4 w-4 text-purple-400" />
              Skyline Height Benchmarks
            </span>
            <p className="mt-2 font-mono text-3xl font-extrabold text-purple-300">
              {stats.tallestHeight.toFixed(1)}m
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Peak monument • {stats.averageHeight.toFixed(1)}m city average
            </p>
          </div>
        </section>

        {/* Languages & Active Districts */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6">
            <div className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-sky-400" />
              <h2 className="text-lg font-extrabold text-white">
                Most Popular Primary Languages
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Distribution across all developers in the 2026 city.
            </p>
            <div className="mt-4 space-y-2.5">
              {stats.topLanguages.map((item) => (
                <div key={item.language} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{item.language}</span>
                    <span className="font-mono text-slate-300">
                      {item.count} builders ({item.sharePct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300"
                      style={{ width: `${Math.min(100, Math.max(4, item.sharePct * 3))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-amber-300" />
              <h2 className="text-lg font-extrabold text-white">
                Most Active City Districts
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Public 2026 commit volume and average tower height per district.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-400/15 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-3">District</th>
                    <th className="py-2.5 pr-3 text-right">Towers</th>
                    <th className="py-2.5 pr-3 text-right">2026 Commits</th>
                    <th className="py-2.5 text-right">Avg Height</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/10">
                  {stats.districtActivity.map((d) => (
                    <tr key={d.districtType}>
                      <td className="py-2.5 pr-3 font-semibold text-white">
                        {d.label}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-slate-200">
                        {d.towerCount}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-emerald-300">
                        {d.totalCommits.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right font-mono text-amber-300">
                        {d.avgHeight.toFixed(1)}m
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 border-t border-slate-400/15 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Architectural Tier Breakdown
              </h3>
              <div className="mt-3 grid grid-cols-5 gap-2 text-center">
                {stats.tierDistribution.map((tier) => (
                  <div
                    key={tier.tier}
                    className="rounded-xl border border-slate-400/15 bg-slate-900/70 p-2.5"
                  >
                    <p className="text-[10px] font-semibold text-slate-400">
                      Tier {tier.tier}
                    </p>
                    <p className="mt-1 font-mono text-base font-bold text-white">
                      {tier.count}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Tallest Towers Snapshot */}
        <section className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-white">
                Tallest Towers Right Now
              </h2>
              <p className="text-xs text-slate-400">
                Highest 2026 towers across real GitHub builders.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/25 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span>Full Leaderboard</span>
              </Link>
              <Link
                href="/world"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Fly Skyline</span>
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stats.topTowers.map((tower) => (
              <Link
                key={tower.id}
                href={getDeveloperYearPath(tower.developer.username)}
                className="flex items-center justify-between rounded-2xl border border-slate-400/15 bg-slate-900/70 p-3.5 transition hover:border-sky-400/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    #{tower.cityRank} {tower.developer.displayName}
                  </p>
                  <p className="truncate font-mono text-xs text-sky-300">
                    @{tower.developer.username} • {tower.developer.primaryLanguage}
                  </p>
                </div>
                <div className="ml-3 shrink-0 text-right">
                  <p className="font-mono text-sm font-bold text-amber-300">
                    {tower.virtualHeight.toFixed(1)}m
                  </p>
                  <p className="font-mono text-[10px] text-slate-400">
                    {tower.developer.publicCommits.toLocaleString()} commits
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-5 flex items-center gap-2 rounded-xl bg-slate-900/80 px-4 py-3 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Geographic user counts are intentionally omitted because Gitropolis
              does not store country or home city metadata in the public{" "}
              <code className="text-slate-200">developers</code> database schema.
            </span>
          </div>
        </section>

        <PageFaq
          id="stats-faq"
          heading="About these statistics"
          items={STATS_FAQ_ITEMS}
        />
      </main>

      <Footer />
    </div>
  );
}
