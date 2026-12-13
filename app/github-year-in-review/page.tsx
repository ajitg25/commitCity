import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Code2, Flame, Share2 } from "lucide-react";
import { SeoGuideShell } from "@/components/seo/SeoGuideShell";
import {
  createFaqSchema,
  createSoftwareAppSchema,
  JsonLd,
} from "@/components/seo/JsonLd";
import { PageFaq } from "@/components/seo/PageFaq";
import { YEAR_IN_REVIEW_FAQ_ITEMS } from "@/lib/seo/page-faq-data";
import { SITE_URL } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "GitHub Year in Review 2026 – Free Coding Recap",
  description:
    "Create your 2026 GitHub Year in Review with zero OAuth login. View your coding recap, best commit streak, top language, and shareable 3D tower card.",
  alternates: {
    canonical: "/github-year-in-review",
  },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: "GitHub Year in Review 2026 · Gitropolis",
    description:
      "A free GitHub Wrapped alternative for your 2026 coding recap — inspect streaks, contribution heatmaps, and your 3D skyscraper card.",
    url: "/github-year-in-review",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "GitHub Year in Review 2026 · Gitropolis",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GitHub Year in Review 2026 · Gitropolis",
    description:
      "Generate a free 2026 coding recap and 3D developer tower from any public GitHub username.",
    images: ["/opengraph-image"],
  },
};

export default function GitHubYearInReviewPage() {
  return (
    <SeoGuideShell
      currentPath="/github-year-in-review"
      breadcrumbName="GitHub Year in Review 2026"
      badgeText="2026 Coding Recap & GitHub Wrapped Alternative"
      h1Prefix="GitHub Year in Review 2026:"
      h1Accent="Every Commit on the Skyline."
      intro="Looking for a fast, privacy-respecting GitHub Wrapped alternative? Turn your 2026 public commit history into an interactive developer year in review with streaks, primary stack telemetry and a downloadable PNG tower card."
      searchSource="year_in_review_page"
      searchPlaceholder="Enter GitHub username for 2026 recap..."
      searchButtonLabel="View 2026 Recap"
      activeNav="guide"
    >
      <JsonLd
        data={createSoftwareAppSchema({
          name: "Gitropolis — GitHub Year in Review 2026",
          url: `${SITE_URL}/github-year-in-review`,
          description:
            "Free 2026 GitHub year in review and contribution visualizer turning public commits into a persistent 3D tower and share card.",
        })}
      />

      <JsonLd data={createFaqSchema(YEAR_IN_REVIEW_FAQ_ITEMS)} />

      {/* What your 2026 coding recap includes */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <CalendarDays className="h-5 w-5 text-sky-400" />
          <h2 className="mt-3 text-base font-bold text-white">
            Full 2026 Heatmap
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Visualize your week-by-week 2026 contribution cadence directly on your
            permanent profile page.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <Flame className="h-5 w-5 text-orange-400" />
          <h2 className="mt-3 text-base font-bold text-white">
            Longest Streak Tracking
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Automatically computes your longest continuous daily streak inside the
            2026 contribution window.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <Code2 className="h-5 w-5 text-emerald-400" />
          <h2 className="mt-3 text-base font-bold text-white">
            Top Stack &amp; Repo
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Surfaces your primary public language and most active non-fork public
            repository alongside your city rank.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5">
          <Share2 className="h-5 w-5 text-amber-300" />
          <h2 className="mt-3 text-base font-bold text-white">
            Ready-to-Post Tower Card
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Includes Share on X, clipboard PNG copy, native mobile file sharing,
            and direct PNG download.
          </p>
        </article>
      </section>

      {/* Why choose a persistent 3D year-in-review */}
      <section className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6 sm:p-8">
        <h2 className="text-xl font-extrabold text-white">
          Why Engineers Prefer Gitropolis Over Static Recap Generators
        </h2>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div className="space-y-3 text-sm leading-relaxed text-slate-300">
            <p>
              Most year-in-review wrappers generate disposable slide decks that
              require full OAuth repository permissions and vanish after December.
              Gitropolis is built around public verifiable activity and an
              explorable Three.js world that grows all year long.
            </p>
            <p>
              Even better, checking any teammate or open-source maintainer is a
              single public username lookup — no invitations or tokens needed on
              the client side.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-400/15 bg-slate-900/70 p-5 text-xs leading-relaxed text-slate-300">
            <h3 className="text-sm font-bold text-white">
              Transparent Commit Accounting
            </h3>
            <ul className="mt-3 space-y-2">
              <li>
                • Tower height uses 2026 <strong>public</strong> repository
                commits only.
              </li>
              <li>
                • Private contribution totals never inflate public leaderboard
                rank or skyscraper height.
              </li>
              <li>
                • Profiles refresh automatically after a 15-minute cache window or
                via manual refresh.
              </li>
            </ul>
            <Link
              href="/data-and-privacy"
              className="mt-4 inline-block font-semibold text-sky-300 hover:text-sky-200"
            >
              Read our full Data &amp; Privacy methodology →
            </Link>
          </div>
        </div>
      </section>

      <PageFaq
        id="year-in-review-faq"
        heading="GitHub Year in Review 2026: common questions"
        items={YEAR_IN_REVIEW_FAQ_ITEMS}
      />
    </SeoGuideShell>
  );
}
