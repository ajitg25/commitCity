import type { Metadata } from "next";
import { cache } from "react";
import { DISTRICT_SPECS } from "@/constants/districts";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getGitropolisRepository } from "@/lib/db/repository";
import { TemporarilyUnavailableError } from "@/lib/errors";
import { hasServerGitHubToken } from "@/lib/github/client";
import { lookupPublicGitHubDeveloper } from "@/lib/github/service";
import {
  getDeveloperYearPath,
  isIndexableDeveloperProfile,
} from "@/lib/seo/profile";
import type { DeveloperProfile, TowerData } from "@/types/developer";

export interface ResolvedDeveloperProfile {
  developer: DeveloperProfile | null;
  tower: TowerData | null;
  lookupError: string | null;
}

/**
 * Resolves a developer's 2026 Gitropolis profile and tower once per request
 * using React's per-request cache so `generateMetadata` and `Page` share the
 * same database and GitHub lookup without duplicate requests.
 */
export const resolveDeveloperProfile = cache(
  async (rawUsername: string): Promise<ResolvedDeveloperProfile> => {
    const decodedUsername = decodeURIComponent(rawUsername).trim().replace(/^@/, "");
    if (!decodedUsername) {
      return {
        developer: null,
        tower: null,
        lookupError: "Invalid GitHub username.",
      };
    }

    const repo = getGitropolisRepository();
    let matchedDev = await repo.getDeveloperByUsername(decodedUsername);
    let lookupError: string | null = null;

    const ageMs = matchedDev ? Date.now() - Date.parse(matchedDev.lastSyncedAt) : 0;
    const needsTokenUpgrade = Boolean(
      matchedDev &&
        matchedDev.dataQuality === "estimated" &&
        hasServerGitHubToken() &&
        (matchedDev.dataNote?.includes("GITHUB_TOKEN") || ageMs > 1000 * 60 * 2)
    );
    const needsLiveSync =
      !matchedDev ||
      needsTokenUpgrade ||
      (matchedDev.dataQuality !== "mock" && ageMs > 1000 * 60 * 15);

    if (needsLiveSync) {
      const liveResult = await lookupPublicGitHubDeveloper(
        decodedUsername,
        "global"
      );
      if (liveResult.developer) {
        try {
          const saved = await repo.upsertDeveloperAndAssignTower(liveResult.developer);
          matchedDev = saved.developer;
        } catch (err) {
          console.error(`[Gitropolis][Profile] Could not save @${decodedUsername}.`, err);
          // A returning developer can still be served from the stored record
          if (!matchedDev) {
            throw new TemporarilyUnavailableError(`Could not save @${decodedUsername}.`, { cause: err });
          }
        }
      } else if (!matchedDev) {
        if (!liveResult.notFound) {
          throw new TemporarilyUnavailableError(`Lookup failed for @${decodedUsername}.`);
        }
        lookupError = liveResult.error ?? "Developer not found on GitHub.";
      }
    }

    if (!matchedDev) {
      return {
        developer: null,
        tower: null,
        lookupError,
      };
    }

    const allDevelopers = await repo.listAllDevelopers();
    const isMatch = (username: string) =>
      username.toLowerCase() === matchedDev!.username.toLowerCase();
    const world = generateCityWorld({
      cityId: "global",
      // A just-saved developer may not be in the roster read yet
      developers: allDevelopers.some((d) => isMatch(d.username))
        ? allDevelopers
        : [...allDevelopers, matchedDev],
    });

    const tower = world.towers.find((t) => isMatch(t.developer.username));
    if (!tower) {
      console.error(`[Gitropolis][Profile] No tower could be placed for @${matchedDev.username}.`);
      throw new TemporarilyUnavailableError(`No tower for @${matchedDev.username}.`);
    }

    return {
      developer: matchedDev,
      tower,
      lookupError: null,
    };
  }
);

function buildDeveloperTitle(displayName: string, username: string): string {
  // Root layout template appends " · Gitropolis" (13 chars); keep total <= 68 chars.
  const full = `${displayName} (@${username}) — 2026 GitHub Wrapped`;
  if (full.length <= 55) return full;
  const handleOnly = `@${username} — 2026 GitHub Wrapped`;
  if (handleOnly.length <= 55) return handleOnly;
  return `@${username} — 2026 Wrap`;
}

export async function buildDeveloperYearMetadata(
  rawUsername: string
): Promise<Metadata> {
  const { developer, tower } = await resolveDeveloperProfile(rawUsername);

  if (!developer || !tower) {
    return {
      title: "Developer Tower Not Found",
      description:
        "No public 2026 GitHub profile was found for this username in Gitropolis.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const profilePath = getDeveloperYearPath(developer.username);
  const ogImage = `/api/og/${encodeURIComponent(developer.username)}`;
  const districtLabel = DISTRICT_SPECS[tower.districtType].label;
  const commitsText = `${developer.publicCommits.toLocaleString()} public 2026 commits`;
  const heightText = `${tower.virtualHeight.toFixed(1)}m`;
  const indexable = isIndexableDeveloperProfile(developer);
  const pageTitle = buildDeveloperTitle(developer.displayName, developer.username);

  return {
    title: pageTitle,
    description: `${developer.displayName}'s 2026 GitHub Wrapped on Gitropolis: ${commitsText}, ${heightText} Tier ${tower.tier} skyscraper in ${districtLabel} (Rank #${tower.cityRank}).`,
    alternates: {
      canonical: profilePath,
    },
    robots: indexable
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        }
      : {
          index: false,
          follow: true,
        },
    openGraph: {
      title: `${developer.displayName} (@${developer.username}) — 2026 Gitropolis Tower`,
      description: `${commitsText} • ${heightText} ${tower.tierName} in ${districtLabel}`,
      url: profilePath,
      images: [{ url: ogImage, width: 1200, height: 630 }],
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title: `${developer.displayName} (@${developer.username}) — 2026 GitHub Wrapped`,
      description: `${commitsText} • ${heightText} skyscraper on Gitropolis`,
      images: [ogImage],
    },
  };
}
