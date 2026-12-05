import type { Metadata } from "next";
import Link from "next/link";
import { EyeOff, LockOpen, RefreshCw, ShieldCheck } from "lucide-react";
import { SeoGuideShell } from "@/components/seo/SeoGuideShell";

export const metadata: Metadata = {
  title: "Data Sources, Methodology & Privacy",
  description:
    "How Gitropolis handles GitHub public data: zero OAuth login, no private repository access, transparent data quality badges and 15-minute public sync caching.",
  alternates: {
    canonical: "/data-and-privacy",
  },
  openGraph: {
    title: "Data & Privacy · Gitropolis",
    description:
      "Public-only GitHub wrapped architecture: zero account login, private commits excluded, and transparent verified vs estimated badges.",
    url: "/data-and-privacy",
  },
  twitter: {
    card: "summary_large_image",
    title: "Data & Privacy · Gitropolis",
    description:
      "How Gitropolis computes 2026 towers safely using public GitHub metadata without OAuth scopes.",
  },
};

export default function DataAndPrivacyPage() {
  return (
    <SeoGuideShell
      currentPath="/data-and-privacy"
      breadcrumbName="Data & Privacy"
      badgeText="Transparency & Public-Only Security"
      h1Prefix="Data Sources &"
      h1Accent="Privacy Guarantees."
      intro="Gitropolis is designed around read-only public GitHub metadata. You never log in, never authorize repository scopes, and private commits are excluded from leaderboard competition."
      searchSource="data_privacy_page"
      searchPlaceholder="Check any public GitHub profile..."
      searchButtonLabel="Inspect Public Data"
      activeNav="guide"
    >
      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
          <LockOpen className="h-5 w-5 text-emerald-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Zero GitHub OAuth or User Passwords
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            Unlike wrapped sites that ask for broad GitHub OAuth tokens,
            Gitropolis performs server-side lookups using only public GitHub
            usernames. Visitors never sign in or grant read/write access to any
            personal repository.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
          <EyeOff className="h-5 w-5 text-sky-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Private Repositories Are Excluded
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            Even if GitHub's GraphQL API counts restricted private activity for
            calendar squares, Gitropolis extracts{" "}
            <code className="text-sky-300">totalCommitContributions</code>{" "}
            strictly for public repositories so every developer's skyscraper
            height reflects open public contributions.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
          <ShieldCheck className="h-5 w-5 text-amber-300" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Honest Data Quality Labels
          </h2>
          <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            <li>
              <strong className="text-emerald-300">Verified:</strong> Retrieved via
              authenticated server-side GitHub GraphQL{" "}
              <code className="text-sky-300">contributionsCollection</code> for 2026.
            </li>
            <li>
              <strong className="text-sky-300">Estimated:</strong> Fallback public
              contribution calendar + Commit Search parsing when GraphQL quota is unavailable.
            </li>
            <li>
              <strong className="text-slate-200">Sample Residents:</strong> Pre-seeded
              illustrative 2026 city blocks clearly marked as non-live sample residents
              and excluded from search indexing.
            </li>
          </ul>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
          <RefreshCw className="h-5 w-5 text-purple-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Stored Fields, Caching &amp; Indexability Rules
          </h2>
          <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            <li>
              • Persists only public GitHub profile fields (`username`, display name,
              avatar URL, bio, primary language, top public repo, 2026 public commit count,
              and assigned plot coordinates).
            </li>
            <li>
              • Synced profiles are cached for 15 minutes before refreshing automatically.
            </li>
            <li>
              • Sample residents, invalid usernames, and zero-commit accounts are
              automatically excluded from XML sitemaps and marked{" "}
              <code className="text-sky-300">noindex</code>.
            </li>
          </ul>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6 text-xs leading-relaxed text-slate-300 sm:text-sm">
        <p>
          Want to see the aggregate dataset live? Inspect the{" "}
          <Link href="/stats" className="font-semibold text-sky-300 hover:text-sky-200">
            2026 Developer City Statistics report
          </Link>{" "}
          or review how tower heights are scored on{" "}
          <Link href="/how-it-works" className="font-semibold text-sky-300 hover:text-sky-200">
            How It Works
          </Link>
          .
        </p>
      </section>
    </SeoGuideShell>
  );
}
