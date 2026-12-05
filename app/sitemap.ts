import type { MetadataRoute } from "next";
import { getGitropolisRepository } from "@/lib/db/repository";
import { SITE_URL, STATIC_LAST_MODIFIED } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/github-wrapped-2026`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/world`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/leaderboard`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.85,
    },
  ];

  try {
    const developers = await getGitropolisRepository().listAllDevelopers();
    const realAndTop = developers
      .filter((d) => d.dataQuality !== "mock")
      .concat(developers.filter((d) => d.dataQuality === "mock").slice(0, 20));

    const developerEntries: MetadataRoute.Sitemap = realAndTop.map((dev) => ({
      url: `${SITE_URL}/developer/${encodeURIComponent(dev.username)}`,
      lastModified: dev.lastSyncedAt.slice(0, 10) || STATIC_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: dev.dataQuality !== "mock" ? 0.8 : 0.6,
    }));

    return [...staticRoutes, ...developerEntries];
  } catch {
    return staticRoutes;
  }
}
