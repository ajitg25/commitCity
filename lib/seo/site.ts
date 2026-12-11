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
  "Discover your GitHub Wrapped 2026 on Gitropolis. Turn your public GitHub contributions into a unique 3D skyscraper, explore the developer city and share your tower.";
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
