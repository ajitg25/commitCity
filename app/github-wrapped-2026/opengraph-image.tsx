import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderGitropolisOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt =
  "Free 2026 GitHub Wrapped Generator — Turn Your Commits Into a 3D Tower";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default function WrappedOpenGraphImage() {
  return renderGitropolisOgCard({
    badge: "2026 GITHUB WRAPPED",
    headlinePrimary: "Free 2026 GitHub Wrapped.",
    headlineAccent: "Built as a 3D Tower.",
    subtitle:
      "Zero OAuth login required. Enter your GitHub username to claim your persistent skyscraper and share your 1200x630 wrap card on X.",
    accentColor: "#fbbf24",
  });
}
