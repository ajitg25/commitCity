"use client";

import { useEffect } from "react";
import { trackAnalyticsEvent } from "@/lib/analytics/events";

interface ProfileAnalyticsTrackerProps {
  username: string;
  publicCommits: number;
  tier: number;
  dataQuality: string;
}

export function ProfileAnalyticsTracker({
  username,
  publicCommits,
  tier,
  dataQuality,
}: ProfileAnalyticsTrackerProps) {
  useEffect(() => {
    let referrerType = "direct";
    if (typeof document !== "undefined" && document.referrer) {
      const ref = document.referrer.toLowerCase();
      if (ref.includes("google.") || ref.includes("bing.") || ref.includes("duckduckgo.")) {
        referrerType = "search";
      } else if (
        ref.includes("chatgpt.com") ||
        ref.includes("perplexity.ai") ||
        ref.includes("gemini.google")
      ) {
        referrerType = "ai_search";
      } else if (ref.includes("t.co") || ref.includes("x.com") || ref.includes("twitter.")) {
        referrerType = "social_x";
      } else {
        referrerType = "referral";
      }
    }

    trackAnalyticsEvent("developer_tower_viewed", {
      username: username.toLowerCase(),
      public_commits: publicCommits,
      tower_tier: tier,
      data_quality: dataQuality,
      referrer_type: referrerType,
    });
  }, [username, publicCommits, tier, dataQuality]);

  return null;
}
