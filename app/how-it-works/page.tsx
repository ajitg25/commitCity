import type { Metadata } from "next";
import Link from "next/link";
import { Cpu, Database, Layers, Ruler } from "lucide-react";
import { SeoGuideShell } from "@/components/seo/SeoGuideShell";
import { FaqSection } from "@/components/seo/FaqSection";
import { createFaqSchema, createHowToSchema, JsonLd } from "@/components/seo/JsonLd";
import { BUILDING_TIERS } from "@/lib/calculations/buildingTier";
import { calculateVirtualTowerHeight } from "@/lib/calculations/towerHeight";

export const metadata: Metadata = {
  title: "How Gitropolis Works – Tower Height & 3D Engine",
  description:
    "How Gitropolis computes virtual tower height from 2026 public GitHub commits, locks concentric plots in Postgres, and renders 3D towers in Three.js.",
  alternates: {
    canonical: "/how-it-works",
  },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: "How Gitropolis Works · Architecture & Tower Formula",
    description:
      "Power-log height curve H = 5 + 7.2 * (log10(commits + 1) ^ 1.65), persistent concentric plots and deterministic Three.js world generation.",
    url: "/how-it-works",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "How Gitropolis Works · Architecture & Tower Formula",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "How Gitropolis Works · Architecture & Tower Formula",
    description:
      "Inside Gitropolis: 2026 GitHub commit collection, tower height curve and expanding concentric 3D districts.",
    images: ["/opengraph-image"],
  },
};

const EXAMPLE_MILESTONES = [0, 10, 40, 100, 200, 500, 800, 2000, 5000];

export default function HowItWorksPage() {
  return (
    <SeoGuideShell
      currentPath="/how-it-works"
      breadcrumbName="How It Works"
      badgeText="Engineering & Scoring Methodology"
      h1Prefix="How Gitropolis Turns"
      h1Accent="2026 Commits Into Architecture."
      intro="A transparent walkthrough of how Gitropolis queries public 2026 GitHub activity, computes skyscraper height on a softened power-log curve and preserves permanent city coordinates as new builders join."
      searchSource="how_it_works_page"
      searchPlaceholder="Test any GitHub username right now..."
      searchButtonLabel="Calculate Tower"
      activeNav="guide"
    >
      <JsonLd data={createHowToSchema()} />
      <JsonLd data={createFaqSchema()} />

      {/* Four Architecture Pillars */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <Database className="h-5 w-5 text-emerald-400" />
          <h2 className="mt-3 text-base font-bold text-white">
            1. Public 2026 Data Sync
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Queries GitHub GraphQL <code className="text-sky-300">contributionsCollection</code>{" "}
            for <code className="text-sky-300">2026-01-01</code> to{" "}
            <code className="text-sky-300">2026-12-31</code> using{" "}
            <code className="text-sky-300">totalCommitContributions</code>{" "}
            excluding restricted/private counts.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <Ruler className="h-5 w-5 text-amber-300" />
          <h2 className="mt-3 text-base font-bold text-white">
            2. Power-Log Tower Scaling
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Maps commits to meters with{" "}
            <code className="text-sky-300">H = 5 + 7.2 × log10(commits + 1)^1.65</code>{" "}
            so early contributors appear as legible cottages without letting ultra-high
            commit counts dwarf the skyline.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <Layers className="h-5 w-5 text-sky-400" />
          <h2 className="mt-3 text-base font-bold text-white">
            3. Persistent Concentric Plots
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Developers lock a permanent plot code like{" "}
            <code className="text-sky-300">GLB-R02-INNOVATION-000048</code>. When
            active rings fill, outer rings open automatically without moving earlier towers.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <Cpu className="h-5 w-5 text-purple-400" />
          <h2 className="mt-3 text-base font-bold text-white">
            4. Deterministic Three.js City
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Uses Mulberry32 PRNG and FNV-1a username hashing so tower facades, window
            glow and podium geometry remain identical across reloads and devices.
          </p>
        </article>
      </section>

      {/* Interactive Height Reference Table */}
      <section className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              Virtual Height Reference Chart (2026 Formula)
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Exact output of <code className="text-sky-300">calculateVirtualTowerHeight(commits)</code>{" "}
              used across the 3D scene, leaderboard and share cards.
            </p>
          </div>
          <Link
            href="/stats"
            className="text-xs font-semibold text-sky-300 hover:text-sky-200"
          >
            View live database stats →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-400/15 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 pr-4">2026 Public Commits</th>
                <th className="py-3 pr-4">Virtual Height</th>
                <th className="py-3 pr-4">3D Scene Height (0.92×)</th>
                <th className="py-3">Architectural Tier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/10">
              {EXAMPLE_MILESTONES.map((commits) => {
                const height = calculateVirtualTowerHeight(commits);
                const sceneH = Math.round(height * 0.92 * 100) / 100;
                const tier =
                  BUILDING_TIERS.slice()
                    .reverse()
                    .find((t) => commits >= t.minCommits) ?? BUILDING_TIERS[0];
                return (
                  <tr key={commits}>
                    <td className="py-2.5 pr-4 font-mono font-bold text-white">
                      {commits.toLocaleString()} commits
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-amber-300">
                      {height.toFixed(1)}m
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-sky-300">
                      {sceneH.toFixed(2)} units
                    </td>
                    <td className="py-2.5 text-slate-300">
                      Tier {tier.tier} — {tier.name}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6 sm:p-8">
        <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
          Community layer
        </span>
        <h2 className="mt-2 text-xl font-extrabold text-white">
          City Chat &amp; Tower Guestbooks
        </h2>
        <div className="mt-3 space-y-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
          <p>
            Every visitor shares one live City Chat, which opens as a see-through
            panel over the 3D city. New messages arrive instantly through Supabase
            Realtime, and the header shows how many people are online.
          </p>
          <p>
            Every tower also has a guestbook. Hovering a tower shows &ldquo;Leave a
            note for @username&rdquo;; clicking it opens a two-page book that grows
            out of the spot you clicked. Each GitHub user can leave one note per
            tower, and notes are rendered into the developer&apos;s profile page so
            they are part of the page, not loaded later.
          </p>
          <p>
            Posting needs GitHub sign-in. The server checks the session, the
            GitHub account&apos;s age and a send limit before saving a message, and a
            first-time sign-in builds the visitor&apos;s tower automatically. Read
            more on the{" "}
            <Link href="/city-chat" className="font-semibold text-sky-300 hover:text-sky-200">
              City Chat guide
            </Link>
            .
          </p>
        </div>
      </section>

      <FaqSection />
    </SeoGuideShell>
  );
}
