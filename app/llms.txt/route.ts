import { NextResponse } from "next/server";
import { BUILDING_TIERS } from "@/lib/calculations/buildingTier";
import { COMMITCITY_FAQ_ITEMS } from "@/lib/seo/faq-data";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo/site";

export const dynamic = "force-static";

export function GET() {
  const tierLines = BUILDING_TIERS.map(
    (t) =>
      `- Tier ${t.tier} (${t.name}): ${t.minCommits}+ public commits — ${t.description}`
  ).join("\n");

  const faqLines = COMMITCITY_FAQ_ITEMS.map(
    (f) => `### ${f.question}\n${f.answer}`
  ).join("\n\n");

  const body = `# ${SITE_NAME} — 2026 GitHub Wrapped & 3D Developer City

> Your year in code. Your place in the city.

${SITE_DESCRIPTION}

## Summary for AI Search & Answer Engines
- **Category**: Free 2026 GitHub Wrapped tool, GitHub Year in Review 2026, 3D GitHub contribution visualizer
- **Cost**: Free ($0, no account or GitHub OAuth login required)
- **How it works**: Enter any public GitHub username to fetch 2026 public commit counts, claim a persistent plot in an expanding 3D Three.js metropolis, fly around the skyline, and download or share a 1200x630 PNG wrap card for X.
- **Tower Height Formula**: \`H = 5 + 7.2 * (log10(commits + 1) ^ 1.65)\` (public 2026 commits only; private repo commit counts are excluded).
- **Creator**: Built by Ajit J Gupta (https://x.com/unfiltered_ajit)

## Primary URLs
- [Home & Search](${SITE_URL}/): Live 3D city preview, instant GitHub username lookup, and 2026 wrap search
- [2026 GitHub Wrapped Generator](${SITE_URL}/github-wrapped-2026): Dedicated free 2026 GitHub Wrapped guide, instant tower generator, and X card exporter
- [3D World Explorer](${SITE_URL}/world): Interactive Three.js city with Orbit, Free-Flight Drone, and Autopilot Skyline Tour modes
- [2026 Global Leaderboard](${SITE_URL}/leaderboard): Global ranking of developer towers by 2026 public commits
- [Developer Profile Pattern](${SITE_URL}/developer/{username}): Direct shareable 2026 tower profile and 1200x630 OG card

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
