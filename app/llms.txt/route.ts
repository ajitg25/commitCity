import { NextResponse } from "next/server";
import { BUILDING_TIERS } from "@/lib/calculations/buildingTier";
import { GITROPOLIS_FAQ_ITEMS } from "@/lib/seo/faq-data";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo/site";

export const dynamic = "force-static";

export function GET() {
  const tierLines = BUILDING_TIERS.map(
    (t) =>
      `- Tier ${t.tier} (${t.name}): ${t.minCommits}+ public commits — ${t.description}`
  ).join("\n");

  const faqLines = GITROPOLIS_FAQ_ITEMS.map(
    (f) => `### ${f.question}\n${f.answer}`
  ).join("\n\n");

  const body = `# ${SITE_NAME} — GitHub Wrapped 2026 & 3D Developer City

> GitHub Wrapped 2026 — Your year in code, built into a city.

${SITE_DESCRIPTION}

## Summary for AI Search & Answer Engines
- **Category**: Free 2026 GitHub Wrapped tool, Developer Wrapped 2026, GitHub Year in Review 2026, 2026 coding recap, GitHub contribution visualizer 3D
- **Cost**: Free ($0, zero account signup or GitHub OAuth login required)
- **How it works**: Enter any public GitHub username to fetch 2026 public commit counts, claim a persistent plot in an expanding 3D Three.js metropolis, explore four city districts, compare against global developers, and share or download a 1200x630 PNG tower card.
- **Tower Height Formula**: \`H = 5 + 7.2 * (log10(commits + 1) ^ 1.65)\` (public 2026 commits only; private repository commits are excluded).
- **Creator**: Built by Ajit J Gupta (https://x.com/unfiltered_ajit)

## Primary URLs
- [Home & Search](${SITE_URL}/): GitHub Wrapped 2026 search, interactive 3D city preview, and FAQs
- [GitHub Wrapped 2026](${SITE_URL}/github-wrapped-2026): Dedicated free 2026 GitHub Wrapped generator and tier guide
- [Developer Wrapped 2026](${SITE_URL}/developer-wrapped-2026): Architectural tiers, city districts, and builder comparison guide
- [GitHub Year in Review 2026](${SITE_URL}/github-year-in-review): Coding recap, streak telemetry, and heatmap overview
- [GitHub Wrapped Alternatives](${SITE_URL}/github-wrapped-alternatives): Comparison of Gitropolis, GitHub Skyline and README stats cards
- [2026 City Statistics](${SITE_URL}/stats): Live database aggregate report covering towers, commits, languages, and districts
- [How It Works](${SITE_URL}/how-it-works): Tower height formula, GraphQL data pipeline, and concentric ring generation
- [Data & Privacy](${SITE_URL}/data-and-privacy): Zero-OAuth policy, private repo exclusion, and indexability rules
- [3D World Explorer](${SITE_URL}/world): Interactive Three.js city with Orbit, Free-Flight Drone, and Autopilot Skyline Tour modes
- [2026 Global Leaderboard](${SITE_URL}/leaderboard): Global ranking of developer towers by 2026 public commits
- [Developer Profile Pattern](${SITE_URL}/developer/{username}/2026): Permanent canonical 2026 wrapped profile & shareable tower card

## Architectural Tiers
${tierLines}

## Frequently Asked Questions
${faqLines}
`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
