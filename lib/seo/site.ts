export const PRODUCTION_SITE_URL = "https://www.gitropolis.space";

const explicitSiteUrl = (
  process.env.GITROPOLIS_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL
)
  ?.trim()
  .replace(/\/+$/, "");

const customVercelDomain =
  process.env.VERCEL_PROJECT_PRODUCTION_URL &&
  !process.env.VERCEL_PROJECT_PRODUCTION_URL.endsWith(".vercel.app")
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : null;

export const SITE_URL =
  explicitSiteUrl ||
  customVercelDomain ||
  (process.env.VERCEL_ENV === "production"
    ? PRODUCTION_SITE_URL
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : PRODUCTION_SITE_URL);

export const SITE_NAME = "Gitropolis";
export const SITE_TITLE =
  "GitHub Wrapped 2026 – Turn Your Year in Code Into a 3D City | Gitropolis";
export const SITE_DESCRIPTION =
  "Get your free GitHub Wrapped 2026 as a 3D skyscraper in a shared developer city. Explore, chat live with developers and leave a note on their towers.";
export const STATIC_LAST_MODIFIED = "2026-12-11";

export const SITE_KEYWORDS = [
  "GitHub Wrapped 2026",
  "Developer Wrapped 2026",
  "GitHub Year in Review 2026",
  "GitHub recap 2026",
  "2026 coding recap",
  "GitHub contribution summary",
  "GitHub Wrapped alternative",
  "Free developer year in review",
  "GitHub Wrapped without login",
  "GitHub contribution visualizer 3D",
  "developer chat",
  "chat with developers",
  "GitHub developer community",
  "developer guestbook",
  "Gitropolis",
];
