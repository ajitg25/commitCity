import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          "*",
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "Claude-SearchBot",
          "ClaudeBot",
          "Applebot",
          "Google-Extended",
          "GPTBot",
          "Applebot-Extended",
        ],
        allow: [
          "/",
          "/github-wrapped-2026",
          "/developer-wrapped-2026",
          "/github-year-in-review",
          "/github-wrapped-alternatives",
          "/how-it-works",
          "/city-chat",
          "/data-and-privacy",
          "/stats",
          "/world",
          "/leaderboard",
          "/developer/",
          "/api/og/",
          "/llms.txt",
        ],
        disallow: [
          "/api/github/",
          "/api/developers",
          "/api/world",
          "/api/cities",
          "/api/leaderboard",
          "/api/chat",
          "/chat",
          "/auth/",
        ],
      },
    ],
    host: SITE_URL,
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
