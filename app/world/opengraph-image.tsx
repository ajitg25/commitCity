import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderCommitCityOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "CommitCity 3D World Explorer — Fly through the 2026 developer skyline";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default function WorldOpenGraphImage() {
  return renderCommitCityOgCard({
    badge: "3D WORLD EXPLORER",
    headlinePrimary: "Fly through the 2026",
    headlineAccent: "Developer Skyline.",
    subtitle:
      "Orbit, free-fly, or take an autopilot tour across four districts of GitHub contributor towers, parks, and expanding rings.",
    accentColor: "#fbbf24",
  });
}
