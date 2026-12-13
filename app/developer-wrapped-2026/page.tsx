import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Crown, GitCompare, MapPin } from "lucide-react";
import { SeoGuideShell } from "@/components/seo/SeoGuideShell";
import { createSoftwareAppSchema, JsonLd } from "@/components/seo/JsonLd";
import { DISTRICT_SPECS } from "@/constants/districts";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { BUILDING_TIERS } from "@/lib/calculations/buildingTier";
import { calculateVirtualTowerHeight } from "@/lib/calculations/towerHeight";
import { getGitropolisRepository } from "@/lib/db/repository";
import { getDeveloperYearPath } from "@/lib/seo/profile";
import { SITE_URL } from "@/lib/seo/site";
import type { DistrictType } from "@/types/city";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Developer Wrapped 2026 – Compare Towers & Districts",
  description:
    "Explore Developer Wrapped 2026 on Gitropolis. Compare coding output with global builders, unlock tower tiers across four districts, and share your card.",
  alternates: {
    canonical: "/developer-wrapped-2026",
  },
  openGraph: {
    type: "website",
    siteName: "Gitropolis",
    title: "Developer Wrapped 2026 · Gitropolis",
    description:
      "Turn 2026 public GitHub commits into skyscraper tiers, compare towers side-by-side and explore four procedural developer districts.",
    url: "/developer-wrapped-2026",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Developer Wrapped 2026 · Gitropolis",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Developer Wrapped 2026 · Gitropolis",
    description:
      "Your 2026 Developer Wrapped built into a 3D skyline — compare towers, districts and ranks with zero login.",
    images: ["/opengraph-image"],
  },
};

export default async function DeveloperWrapped2026Page() {
  const developers = await getGitropolisRepository().listAllDevelopers();
  const world = generateCityWorld({ cityId: "global", developers });
  const topBuilders = world.towers
    .slice()
    .sort((a, b) => b.developer.publicCommits - a.developer.publicCommits)
    .slice(0, 6);

  return (
    <SeoGuideShell
      currentPath="/developer-wrapped-2026"
      breadcrumbName="Developer Wrapped 2026"
      badgeText="Developer Wrapped 2026 • Global Builder Skyline"
      h1Prefix="Developer Wrapped 2026:"
      h1Accent="Compare Your Code Skyline."
      intro="Go beyond private recap slides. See where your 2026 coding output ranks among active engineers worldwide, inspect architectural tiers across four districts and share your persistent tower URL."
      searchSource="developer_wrapped_page"
      searchPlaceholder="Search any GitHub username to compare..."
      searchButtonLabel="Build My Tower"
      activeNav="guide"
    >
      <JsonLd
        data={createSoftwareAppSchema({
          name: "Gitropolis — Developer Wrapped 2026",
          url: `${SITE_URL}/developer-wrapped-2026`,
          description:
            "Developer Wrapped 2026 experience transforming public GitHub contributions into ranked 3D skyscrapers across four persistent city districts.",
        })}
      />

      {/* Four Districts Overview */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">
            Four Persistent City Districts for 2026 Builders
          </h2>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            Every plot code is permanently anchored inside one of four quadrants
            radiating outward from the central civic plaza.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(DISTRICT_SPECS) as DistrictType[]).map((key) => {
            const spec = DISTRICT_SPECS[key];
            return (
              <article
                key={key}
                className="rounded-2xl border border-slate-400/15 bg-[#0b1428] p-5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: spec.accentColor }}
                  />
                  <h3 className="text-sm font-bold text-white">{spec.label}</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {spec.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Architectural Milestones */}
      <section className="rounded-3xl border border-slate-400/20 bg-[#0b1428] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              Five Architectural Tiers From Cottage to Monument
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Your tier evolves automatically in-place as public 2026 commits add up.
            </p>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>See height formula</span>
          </Link>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-5">
          {BUILDING_TIERS.map((tier) => (
            <div
              key={tier.tier}
              className="rounded-2xl border border-slate-400/15 bg-slate-900/70 p-4"
            >
              <span
                className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold text-slate-950"
                style={{ backgroundColor: tier.badgeColor }}
              >
                Tier {tier.tier}
              </span>
              <h3 className="mt-2.5 text-sm font-bold text-white">{tier.name}</h3>
              <p className="mt-1 font-mono text-xs text-amber-300">
                {tier.minCommits.toLocaleString()}+ commits (
                {calculateVirtualTowerHeight(tier.minCommits).toFixed(1)}m+)
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                {tier.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Compare Friends & Top Towers */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              Top Developer Monuments in the 2026 Skyline
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Click any profile to inspect their 2026 commits, district plot, or
              fly directly to their tower.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <GitCompare className="h-4 w-4 text-sky-400" />
            <span>Top 3 unlock Gold, Silver &amp; Bronze 3D rooftop crowns</span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topBuilders.map((tower) => (
            <Link
              key={tower.id}
              href={getDeveloperYearPath(tower.developer.username)}
              className="flex items-center justify-between rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4 transition hover:border-sky-400/40 hover:bg-[#0f1b35]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {tower.cityRank <= 3 && (
                    <Crown className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  )}
                  <p className="truncate font-bold text-white">
                    #{tower.cityRank} {tower.developer.displayName}
                  </p>
                </div>
                <p className="mt-0.5 truncate font-mono text-xs text-sky-300">
                  @{tower.developer.username} • {tower.developer.primaryLanguage}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                  <MapPin className="h-3 w-3" />
                  <span>{DISTRICT_SPECS[tower.districtType].label}</span>
                </p>
              </div>
              <div className="ml-3 shrink-0 text-right">
                <span className="block font-mono text-sm font-bold text-amber-300">
                  {tower.virtualHeight.toFixed(1)}m
                </span>
                <span className="block font-mono text-[11px] text-slate-400">
                  {tower.developer.publicCommits.toLocaleString()} commits
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </SeoGuideShell>
  );
}
