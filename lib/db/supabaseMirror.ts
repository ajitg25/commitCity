import { getSupabaseServerConfig } from "@/lib/supabase/server";
import type { PlotData } from "@/types/city";
import type { DeveloperProfile, TowerData } from "@/types/developer";

/**
 * Mirrors 2026 developer, plot, and tower records into Supabase PostgreSQL
 * when `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` (or
 * `SUPABASE_SERVICE_ROLE_KEY`) are configured.
 */
export async function mirrorTowerRecordToSupabase(
  developer: DeveloperProfile,
  tower: TowerData,
  plot: PlotData
): Promise<void> {
  const config = getSupabaseServerConfig();
  if (!config) return;

  const headers: HeadersInit = {
    apikey: config.secretKey,
    Authorization: `Bearer ${config.secretKey}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=representation",
  };

  try {
    const devRes = await fetch(
      `${config.url}/rest/v1/developers?on_conflict=github_username`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          github_user_id: developer.githubUserId,
          github_username: developer.username,
          display_name: developer.displayName,
          avatar_url: developer.avatarUrl,
          profile_url: developer.profileUrl,
          bio: developer.bio,
          primary_language: developer.primaryLanguage,
          top_repo: developer.topRepo,
          public_commits: developer.publicCommits,
          streak_days: developer.streakDays,
          data_quality: developer.dataQuality,
          data_note: developer.dataNote ?? null,
          calendar: developer.calendar ?? null,
          last_synced_at: developer.lastSyncedAt,
          updated_at: new Date().toISOString(),
        }),
      }
    );

    const devRows = (await devRes.json()) as Array<{ id: string }>;
    const supabaseDeveloperId = devRows?.[0]?.id;
    if (!supabaseDeveloperId) return;

    await fetch(`${config.url}/rest/v1/plots?on_conflict=id`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        id: plot.plotCode,
        ring: plot.ring,
        district_type: plot.districtType,
        plot_number: plot.plotNumber,
        position_x: plot.worldX,
        position_z: plot.worldZ,
        is_occupied: true,
      }),
    });

    await fetch(`${config.url}/rest/v1/towers?on_conflict=developer_id`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        developer_id: supabaseDeveloperId,
        plot_id: plot.plotCode,
        virtual_height: tower.virtualHeight,
        scene_height: tower.sceneHeight,
        building_tier: tower.tier,
        appearance_seed: tower.appearanceSeed,
        updated_at: new Date().toISOString(),
      }),
    });
  } catch {
    // Non-fatal: local SQLite remains authoritative if remote Supabase is unreachable
  }
}
