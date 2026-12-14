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
