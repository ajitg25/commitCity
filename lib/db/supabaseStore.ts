import { getCityConfig } from "@/constants/cities";
import { getSupabaseServerConfig } from "@/lib/supabase/server";
import type { PlotData } from "@/types/city";
import type {
  ContributionDay,
  DeveloperProfile,
  TowerData,
} from "@/types/developer";

interface SupabaseDeveloperRow {
  id: string;
  github_user_id: number;
  github_username: string;
  display_name: string;
  avatar_url: string;
  profile_url: string;
  bio: string;
  primary_language: string;
  top_repo: string;
  public_commits: number;
  streak_days: number;
  data_quality: string;
  data_note: string | null;
  calendar?: ContributionDay[] | null;
  last_synced_at: string;
  created_at?: string;
  towers: { plot_id: string } | Array<{ plot_id: string }> | null;
}

function mapSupabaseRowToProfile(row: SupabaseDeveloperRow): DeveloperProfile {
  const globalCity = getCityConfig("global");
  const plotId = Array.isArray(row.towers)
    ? row.towers[0]?.plot_id
    : row.towers?.plot_id;

  return {
    id: row.id,
    githubUserId: row.github_user_id,
    username: row.github_username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    profileUrl: row.profile_url,
    bio: row.bio,
    location: globalCity.name,
    cityId: globalCity.id,
    cityName: globalCity.name,
    country: "Global",
    assignedPlotCode: plotId ?? undefined,
    year: 2026,
    publicCommits: row.public_commits,
    dataQuality: (row.data_quality as DeveloperProfile["dataQuality"]) ?? "mock",
    dataNote: row.data_note ?? undefined,
    primaryLanguage: row.primary_language,
    topRepo: row.top_repo,
    streakDays: row.streak_days,
    calendar: row.calendar ?? undefined,
    lastSyncedAt: row.last_synced_at,
    joinedAt: row.created_at,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseServerConfig() !== null;
}

/**
 * Fetches all persisted developers and their assigned plot IDs directly from Supabase
 * using paginated PostgREST requests (handles >1,000 rows cleanly).
 */
export async function listDevelopersFromSupabase(): Promise<DeveloperProfile[] | null> {
  const config = getSupabaseServerConfig();
  if (!config) return null;

  const headers: HeadersInit = {
    apikey: config.secretKey,
    Authorization: `Bearer ${config.secretKey}`,
  };

  const pageSize = 1000;
  let offset = 0;
  const allRows: SupabaseDeveloperRow[] = [];

  while (true) {
    // Exclude the large 365-day `calendar` JSONB column on list reads;
    // only single-profile lookups render the contribution heatmap.
    const url =
      `${config.url}/rest/v1/developers` +
      `?select=id,github_user_id,github_username,display_name,avatar_url,profile_url,bio,primary_language,top_repo,public_commits,streak_days,data_quality,data_note,last_synced_at,created_at,towers(plot_id)` +
      `&order=public_commits.desc,github_username.asc` +
      `&limit=${pageSize}&offset=${offset}`;

    const res = await fetch(url, { headers, cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Supabase read failed (${res.status}): ${await res.text()}`);
    }

    const page = (await res.json()) as SupabaseDeveloperRow[];
    allRows.push(...page);
    if (page.length < pageSize) break;
    offset += pageSize;
  }

  return allRows.map(mapSupabaseRowToProfile);
}

/**
 * Looks up a single developer directly from Supabase by case-insensitive GitHub username.
 */
export async function getDeveloperByUsernameFromSupabase(
  username: string
): Promise<DeveloperProfile | null> {
  const config = getSupabaseServerConfig();
  if (!config) return null;

  const cleaned = username.trim().replace(/^@/, "");
  const url =
    `${config.url}/rest/v1/developers` +
    `?select=*,towers(plot_id)` +
    `&github_username=ilike.${encodeURIComponent(cleaned)}` +
    `&limit=1`;

  const res = await fetch(url, {
    headers: {
      apikey: config.secretKey,
      Authorization: `Bearer ${config.secretKey}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Supabase lookup failed (${res.status}): ${await res.text()}`);
  }

  const rows = (await res.json()) as SupabaseDeveloperRow[];
  return rows[0] ? mapSupabaseRowToProfile(rows[0]) : null;
}

/**
 * Upserts a batch of developers, plots, and towers directly into Supabase PostgreSQL.
 */
export async function upsertBatchToSupabase(
  towers: TowerData[],
  plots: PlotData[]
): Promise<{ ok: boolean; count: number; error?: string }> {
  const config = getSupabaseServerConfig();
  if (!config || towers.length === 0) {
    return { ok: false, count: 0 };
  }

  const headers: HeadersInit = {
    apikey: config.secretKey,
    Authorization: `Bearer ${config.secretKey}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=representation",
  };

  try {
    const now = new Date().toISOString();
    const plotByCode = new Map(plots.map((p) => [p.plotCode, p]));

    const devPayload = towers.map(({ developer }) => ({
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
      updated_at: now,
    }));

    const devRes = await fetch(
      `${config.url}/rest/v1/developers?on_conflict=github_username`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(devPayload),
      }
    );

    if (!devRes.ok) {
      return { ok: false, count: 0, error: await devRes.text() };
    }

    const devRows = (await devRes.json()) as Array<{
      id: string;
      github_username: string;
    }>;
    const idByUsername = new Map(
      devRows.map((r) => [r.github_username.toLowerCase(), r.id])
    );

    const plotPayload = towers
      .map((t) => plotByCode.get(t.plotCode))
      .filter((p): p is PlotData => Boolean(p))
      .map((plot) => ({
        id: plot.plotCode,
        ring: plot.ring,
        district_type: plot.districtType,
        plot_number: plot.plotNumber,
        position_x: plot.worldX,
        position_z: plot.worldZ,
        is_occupied: true,
      }));

    const plotRes = await fetch(`${config.url}/rest/v1/plots?on_conflict=id`, {
      method: "POST",
      headers,
      body: JSON.stringify(plotPayload),
    });

    if (!plotRes.ok) {
      return { ok: false, count: 0, error: await plotRes.text() };
    }

    const towerPayload = towers
      .map((tower) => {
        const devUuid = idByUsername.get(tower.developer.username.toLowerCase());
        if (!devUuid) return null;
        return {
          developer_id: devUuid,
          plot_id: tower.plotCode,
          virtual_height: tower.virtualHeight,
          scene_height: tower.sceneHeight,
          building_tier: tower.tier,
          appearance_seed: tower.appearanceSeed,
          updated_at: now,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const towerRes = await fetch(
      `${config.url}/rest/v1/towers?on_conflict=developer_id`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(towerPayload),
      }
    );

    if (!towerRes.ok) {
      return { ok: false, count: 0, error: await towerRes.text() };
    }

    return { ok: true, count: towerPayload.length };
  } catch (err) {
    return {
      ok: false,
      count: 0,
      error: err instanceof Error ? err.message : "Supabase write failed",
    };
  }
}

/**
 * Removes a developer (their tower cascades) and frees the plot they occupied.
 * Used when GitHub reports the account no longer exists or has been renamed.
 */
export async function deleteDeveloperFromSupabase(
  githubUserId: number,
  plotId?: string
): Promise<void> {
  const config = getSupabaseServerConfig();
  if (!config) return;
  const headers = {
    apikey: config.secretKey,
    Authorization: `Bearer ${config.secretKey}`,
  };

  const devRes = await fetch(
    `${config.url}/rest/v1/developers?github_user_id=eq.${githubUserId}`,
    { method: "DELETE", headers }
  );
  if (!devRes.ok) {
    throw new Error(`Supabase delete failed (${devRes.status}): ${await devRes.text()}`);
  }

  if (plotId) {
    // Tower row is gone (cascade), so the RESTRICT FK no longer blocks this.
    await fetch(`${config.url}/rest/v1/plots?id=eq.${encodeURIComponent(plotId)}`, {
      method: "DELETE",
      headers,
    });
  }
}
