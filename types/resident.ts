/** Shared avatar shapes used by the API, the browser UI and the 3D engine. */

export type ResidentArchetype =
  | "builder"
  | "founder"
  | "designer"
  | "shipper"
  | "reviewer"
  | "architect";

/** A signed-in GitHub user walking around Gitropolis with their own avatar. */
export interface ResidentAvatar {
  githubId: number;
  username: string;
  avatarUrl: string;
  archetype: ResidentArchetype;
  shirtColor: string;
  hairColor: string;
  skinColor: string;
  /** Ephemeral bubble above the avatar, or null when it expired / was cleared. */
  statusEmoji: string | null;
  statusText: string | null;
  linkedinUrl: string | null;
  xUrl: string | null;
  portfolioUrl: string | null;
}

/** The signed-in viewer's own avatar state, including the still-pending expiry. */
export interface ResidentProfile extends ResidentAvatar {
  statusExpiresAt: string | null;
}

/**
 * Device-local avatar for visitors who have not linked GitHub yet. Anyone can
 * become visible and roam the street; the login join happens later.
 */
export interface LocalAvatarConfig {
  archetype: ResidentArchetype;
  shirtColor: string;
  hairColor: string;
  skinColor: string;
  /** Present once the visitor links GitHub, so the avatar can use their handle. */
  username: string | null;
  statusEmoji: string | null;
  statusText: string | null;
}

