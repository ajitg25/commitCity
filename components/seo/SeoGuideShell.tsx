import Link from "next/link";
import type { ReactNode } from "react";
import { Compass, Sparkles, Trophy } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/navigation/Navbar";
import { WrappedLookupForm } from "@/components/search/WrappedLookupForm";
import { JsonLd, createBreadcrumbSchema } from "@/components/seo/JsonLd";

interface RelatedLink {
  href: string;
  label: string;
  description: string;
}

const ALL_GUIDE_LINKS: readonly RelatedLink[] = [
  {
    href: "/github-wrapped-2026",
    label: "GitHub Wrapped 2026",
    description: "Free 2026 GitHub Wrapped generator & X share card.",
  },
  {
    href: "/developer-wrapped-2026",
    label: "Developer Wrapped 2026",
    description: "Explore architectural tiers, districts & tower comparisons.",
  },
  {
    href: "/github-year-in-review",
    label: "GitHub Year in Review",
    description: "2026 coding recap, heatmaps & streak highlights.",
  },
  {
    href: "/github-wrapped-alternatives",
    label: "Wrapped Alternatives",
    description: "Gitropolis vs GitHub Skyline vs README stats cards.",
  },
  {
    href: "/stats",
    label: "City Statistics",
    description: "Live 2026 developer metrics, languages & districts.",
  },
  {
    href: "/city-chat",
    label: "City Chat & Guestbooks",
    description: "Chat live with developers and leave notes on towers.",
  },
  {
    href: "/how-it-works",
    label: "How It Works",
    description: "Tower height math, ring geometry & procedural generation.",
  },
  {
    href: "/data-and-privacy",
    label: "Data & Privacy",
    description: "Public-only GitHub data and what optional sign-in stores.",
  },
];

interface SeoGuideShellProps {
  currentPath: string;
  breadcrumbName: string;
  badgeText: string;
  h1Prefix: string;
  h1Accent: string;
  intro: string;
  searchSource: string;
  searchPlaceholder?: string;
  searchButtonLabel?: string;
  activeNav?: "wrap" | "stats" | "guide";
  /** Extra buttons shown first in the hero's button row. */
  heroActions?: ReactNode;
  children: ReactNode;
}

export function SeoGuideShell({
  currentPath,
  breadcrumbName,
  badgeText,
  h1Prefix,
  h1Accent,
  intro,
  searchSource,
  searchPlaceholder = "Enter any GitHub username (e.g. ajitg25, torvalds)",
  searchButtonLabel = "Get My 2026 Wrap",
  activeNav = "guide",
  heroActions,
  children,
}: SeoGuideShellProps) {
  const related = ALL_GUIDE_LINKS.filter((item) => item.href !== currentPath);

  return (
    <div className="flex min-h-screen flex-col bg-[#070d1a] text-slate-100">
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: breadcrumbName, path: currentPath },
        ])}
      />
      <Navbar activeRoute={activeNav} />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-10 sm:px-6">
        <section className="mx-auto max-w-3xl space-y-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/12 px-3.5 py-1 text-xs font-semibold text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{badgeText}</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {h1Prefix}{" "}
            <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-300 bg-clip-text text-transparent">
              {h1Accent}
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-300">
            {intro}
          </p>

          <div className="mx-auto max-w-xl text-left">
            <WrappedLookupForm
              placeholder={searchPlaceholder}
              buttonLabel={searchButtonLabel}
              source={searchSource}
            />
          </div>

          <div
            className={`flex flex-wrap items-center justify-center gap-3 pt-1 ${
              heroActions ? "lg:-mx-16" : ""
            }`}
          >
            {heroActions}
            <Link
              href="/world"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-sky-400 sm:text-sm"
            >
              <Compass className="h-4 w-4" />
              <span>Explore 3D City</span>
            </Link>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-400/25 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-800 sm:text-sm"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              <span>View 2026 Leaderboard</span>
            </Link>
          </div>
        </section>

        {children}

        <section
          aria-labelledby="related-guides-heading"
          className="space-y-4 border-t border-slate-400/15 pt-8"
        >
          <h2
            id="related-guides-heading"
            className="text-lg font-extrabold text-white"
          >
            More 2026 Gitropolis Resources
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4 transition hover:border-sky-400/40 hover:bg-[#0f1b35]"
              >
                <p className="font-bold text-white">{item.label}</p>
                <p className="mt-1 text-xs text-slate-400">{item.description}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
