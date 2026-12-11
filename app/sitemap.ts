import type { MetadataRoute } from "next";
import { getGitropolisRepository } from "@/lib/db/repository";
import {
  getDeveloperYearPath,
  isIndexableDeveloperProfile,
} from "@/lib/seo/profile";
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
      url: `${SITE_URL}/developer-wrapped-2026`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/github-year-in-review`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/stats`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/world`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/leaderboard`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/city-chat`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/github-wrapped-alternatives`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/how-it-works`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/data-and-privacy`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.75,
    },
  ];

  try {
    const developers = await getGitropolisRepository().listAllDevelopers();
    const indexable = developers.filter((dev) =>
      isIndexableDeveloperProfile(dev)
    );

    const developerEntries: MetadataRoute.Sitemap = indexable.map((dev) => ({
      url: `${SITE_URL}${getDeveloperYearPath(dev.username)}`,
      lastModified: dev.lastSyncedAt.slice(0, 10) || STATIC_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    // Leaderboard pages 2..N (25 per page) so crawlers reach every profile.
    const pageCount = Math.ceil(developers.length / 25);
    const leaderboardPages: MetadataRoute.Sitemap = Array.from(
      { length: Math.max(0, pageCount - 1) },
      (_, i) => ({
        url: `${SITE_URL}/leaderboard?page=${i + 2}`,
        lastModified: STATIC_LAST_MODIFIED,
        changeFrequency: "daily" as const,
        priority: 0.6,
      })
    );

    return [...staticRoutes, ...leaderboardPages, ...developerEntries];
  } catch {
    return staticRoutes;
  }
}
