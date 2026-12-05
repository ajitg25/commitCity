export const SITE_URL =
  process.env.GITROPOLIS_SITE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const SITE_NAME = "Gitropolis";
export const SITE_TITLE =
  "Gitropolis — Free 2026 GitHub Wrapped & 3D Developer City";
export const SITE_DESCRIPTION =
  "Get your free 2026 GitHub Wrapped with no login required. Turn your 2026 public GitHub commits into a 3D skyscraper, explore the global developer city, and download a shareable X tower card.";
export const STATIC_LAST_MODIFIED = "2026-12-05";

export const SITE_KEYWORDS = [
  "GitHub Wrapped 2026",
  "2026 GitHub Wrap",
  "GitHub Year in Review 2026",
  "GitHub Wrapped without login",
  "GitHub contribution visualizer 3D",
  "Gitropolis",
  "GitHub 3D city",
  "developer skyline",
  "2026 GitHub commits card",
  "GitHub Wrapped X share card",
];
