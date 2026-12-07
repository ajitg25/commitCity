"use client";

import { track as vercelTrack } from "@vercel/analytics";

declare global {
  interface Window {
    gtag?: (
      command: "event" | "config" | "js",
      targetOrName: string | Date,
      params?: Record<string, string | number | boolean | undefined>
    ) => void;
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export function trackAnalyticsEvent(
  name: string,
  params: Record<string, string | number | boolean> = {}
): void {
  if (typeof window === "undefined") return;

  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, params);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: name, ...params });
    }
  } catch {
    // Ignore third-party blocker errors cleanly
  }

  try {
    vercelTrack(name, params);
  } catch {
    // Ignore Vercel Analytics client errors cleanly
  }
}

export function trackDeveloperSearch(username: string, source: string): void {
  trackAnalyticsEvent("developer_username_search", {
    username: username.toLowerCase(),
    search_source: source,
  });
}

export function trackTowerShare(
  method: "x_intent" | "web_share" | "copy_image" | "download_card",
  username: string,
  tier: number
): void {
  trackAnalyticsEvent("share_tower_clicked", {
    share_method: method,
    username: username.toLowerCase(),
    tower_tier: tier,
  });
}

export function trackWorldExploration(target: string, source: string): void {
  trackAnalyticsEvent("explore_3d_world_click", {
    target,
    source,
  });
}

export function trackSponsorClick(sponsor: string): void {
  trackAnalyticsEvent("sponsor_helicopter_clicked", { sponsor });
}

export function trackFounderProfileClick(): void {
  trackAnalyticsEvent("founder_blimp_clicked", { destination: "x" });
}
