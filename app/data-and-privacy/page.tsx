import type { Metadata } from "next";
import Link from "next/link";
import { EyeOff, LockOpen, MessagesSquare, RefreshCw, ShieldCheck } from "lucide-react";
import { SeoGuideShell } from "@/components/seo/SeoGuideShell";

export const metadata: Metadata = {
  title: "Data Sources, Methodology & Privacy",
  description:
    "Public-only GitHub Wrapped 2026: no OAuth login, private commits excluded, transparent verified vs estimated badges, and 15-minute profile caching.",
  alternates: {
    canonical: "/data-and-privacy",
  },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: "Data & Privacy · Gitropolis",
    description:
      "Public-only GitHub wrapped architecture: zero account login, private commits excluded, and transparent verified vs estimated badges.",
    url: "/data-and-privacy",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Data & Privacy · Gitropolis",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Data & Privacy · Gitropolis",
    description:
      "How Gitropolis computes 2026 towers safely using public GitHub metadata without OAuth scopes.",
    images: ["/opengraph-image"],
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
      intro="Gitropolis is designed around read-only public GitHub metadata. You never need to log in to get your Wrapped, you never authorize repository scopes, and private commits are excluded from leaderboard competition. GitHub sign-in is optional and only used to post in City Chat and tower guestbooks."
      searchSource="data_privacy_page"
      searchPlaceholder="Check any public GitHub profile..."
      searchButtonLabel="Inspect Public Data"
      activeNav="guide"
    >
      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
          <LockOpen className="h-5 w-5 text-emerald-400" />
          <h2 className="mt-3 text-lg font-bold text-white">
            No Login to Get Your Wrapped
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            Unlike wrapped sites that ask for broad GitHub OAuth tokens,
            Gitropolis performs server-side lookups using only public GitHub
            usernames. Looking up any developer needs no sign-in, and nobody
            ever grants read/write access to a personal repository.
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
              • Invalid usernames and zero-commit accounts are
              automatically excluded from XML sitemaps and marked{" "}
              <code className="text-sky-300">noindex</code>.
            </li>
          </ul>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-6">
        <MessagesSquare className="h-5 w-5 text-sky-400" />
        <h2 className="mt-3 text-lg font-bold text-white">
          Optional GitHub Sign-In for City Chat &amp; Guestbooks
        </h2>
        <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
          <li>
            • Only needed to post in{" "}
            <Link href="/city-chat" className="font-semibold text-sky-300 hover:text-sky-200">
              City Chat
            </Link>{" "}
            or leave a tower guestbook note. Reading both is open to everyone.
          </li>
          <li>
            • Uses GitHub sign-in through Supabase Auth to confirm who you are. No
            repository access is requested.
          </li>
          <li>
            • Stores your GitHub user id, username, avatar and account creation
            date (used to block brand-new spam accounts), plus the messages and
            notes you post.
          </li>
          <li>
            • Chat messages and guestbook notes are public, including on
            developer profile pages that search engines can index. Don&apos;t
            post anything private.
          </li>
          <li>
            • Signing in for the first time builds your 2026 tower from public
            data, the same as a username search. To remove your data or a
            message, use the{" "}
            <Link href="/contact" className="font-semibold text-sky-300 hover:text-sky-200">
              contact page
            </Link>
            .
          </li>
        </ul>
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
