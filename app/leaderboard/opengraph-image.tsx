import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderCommitCityOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "CommitCity 2026 Global Leaderboard — Tallest Developer Towers";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default function LeaderboardOpenGraphImage() {
  return renderCommitCityOgCard({
    badge: "GLOBAL LEADERBOARD",
    headlinePrimary: "Tallest Towers &",
    headlineAccent: "Top 2026 Builders.",
    subtitle:
      "Compare 2026 public GitHub commits, tower heights, and architectural tiers across the global CommitCity skyline.",
    accentColor: "#34d399",
  });
}
