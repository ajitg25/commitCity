import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderGitropolisOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "Gitropolis — Your year in code. Your place in the city.";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default function OpenGraphImage() {
  return renderGitropolisOgCard({
    badge: "2026 EDITION",
    headlinePrimary: "Your year in code.",
    headlineAccent: "Your place in the city.",
    subtitle:
      "Explore an expanding global 3D metropolis where every GitHub developer's 2026 commits raise their tower in the skyline.",
  });
}
