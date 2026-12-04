import type { DatabaseSync } from "node:sqlite";
import { getCityConfig } from "@/constants/cities";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getMockDevelopersForCity } from "@/lib/data/mockDevelopers";
import { getSqliteDatabase } from "@/lib/db/sqliteStore";
import { mirrorTowerRecordToSupabase } from "@/lib/db/supabaseMirror";
import type { PlotData } from "@/types/city";
import type {
  ContributionDay,
  DeveloperProfile,
  TowerData,
} from "@/types/developer";

interface DeveloperJoinRow {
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
  calendar_json: string | null;
  last_synced_at: string;
  plot_id: string | null;
}

function rowToProfile(row: DeveloperJoinRow): DeveloperProfile {
  const globalCity = getCityConfig("global");
  let calendar: ContributionDay[] | undefined;
  if (row.calendar_json) {
    try {
      calendar = JSON.parse(row.calendar_json) as ContributionDay[];
    } catch {
      calendar = undefined;
    }
  }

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
    assignedPlotCode: row.plot_id ?? undefined,
    year: 2026,
    publicCommits: row.public_commits,
    dataQuality: (row.data_quality as DeveloperProfile["dataQuality"]) ?? "mock",
    dataNote: row.data_note ?? undefined,
    primaryLanguage: row.primary_language,
    topRepo: row.top_repo,
    streakDays: row.streak_days,
    calendar,
    lastSyncedAt: row.last_synced_at,
  };
}

export class CommitCityRepository {
  private db: DatabaseSync;
  private seeded = false;

  constructor(customDbPath?: string) {
    this.db = getSqliteDatabase(customDbPath);
  }

  private ensureSeeded(): void {
    if (this.seeded) return;
    const countRow = this.db
      .prepare("SELECT COUNT(*) as total FROM developers")
      .get() as { total: number };

    if (countRow.total === 0) {
      const starterDevs = getMockDevelopersForCity("global", 140);
      const initialWorld = generateCityWorld({
        cityId: "global",
        developers: starterDevs,
      });
      this.persistWorldBatch(initialWorld.towers, initialWorld.plots);
    }

    this.seeded = true;
  }

  private persistWorldBatch(towers: TowerData[], plots: PlotData[]): void {
    const plotByCode = new Map(plots.map((p) => [p.plotCode, p]));
    const now = new Date().toISOString();

    const insertDev = this.db.prepare(`
      INSERT OR REPLACE INTO developers (
        id, github_user_id, github_username, display_name, avatar_url,
        profile_url, bio, primary_language, top_repo, public_commits,
        streak_days, data_quality, data_note, calendar_json, last_synced_at,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertPlot = this.db.prepare(`
      INSERT OR REPLACE INTO plots (
        id, ring, district_type, plot_number, position_x, position_z, is_occupied
      ) VALUES (?, ?, ?, ?, ?, ?, 1)
    `);

    const insertTower = this.db.prepare(`
      INSERT OR REPLACE INTO towers (
        id, developer_id, plot_id, virtual_height, scene_height,
        building_tier, appearance_seed, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    this.db.exec("BEGIN");
    try {
      for (const tower of towers) {
        const dev = tower.developer;
        const plot = plotByCode.get(tower.plotCode);
        if (!plot) continue;

        insertDev.run(
          dev.id,
          dev.githubUserId,
          dev.username,
          dev.displayName,
          dev.avatarUrl,
          dev.profileUrl,
          dev.bio,
          dev.primaryLanguage,
          dev.topRepo,
          dev.publicCommits,
          dev.streakDays,
          dev.dataQuality,
          dev.dataNote ?? null,
          dev.calendar ? JSON.stringify(dev.calendar) : null,
          dev.lastSyncedAt,
          now,
          now
        );

        insertPlot.run(
          plot.plotCode,
          plot.ring,
          plot.districtType,
          plot.plotNumber,
          plot.worldX,
          plot.worldZ
        );

        insertTower.run(
          tower.id,
          dev.id,
          plot.plotCode,
          tower.virtualHeight,
          tower.sceneHeight,
          tower.tier,
          tower.appearanceSeed,
          now,
          now
        );
      }
      this.db.exec("COMMIT");
    } catch (err) {
      this.db.exec("ROLLBACK");
      throw err;
    }
  }

  listAllDevelopers(): DeveloperProfile[] {
    this.ensureSeeded();
    const rows = this.db
      .prepare(
        `
        SELECT d.*, t.plot_id
        FROM developers d
        LEFT JOIN towers t ON t.developer_id = d.id
        ORDER BY d.public_commits DESC, d.github_username ASC
      `
      )
      .all() as unknown as DeveloperJoinRow[];

    return rows.map(rowToProfile);
  }

  getDeveloperByUsername(username: string): DeveloperProfile | null {
    this.ensureSeeded();
    const cleaned = username.trim().replace(/^@/, "");
    const row = this.db
      .prepare(
        `
        SELECT d.*, t.plot_id
        FROM developers d
        LEFT JOIN towers t ON t.developer_id = d.id
        WHERE d.github_username = ? COLLATE NOCASE
        LIMIT 1
      `
      )
      .get(cleaned) as unknown as DeveloperJoinRow | undefined;

    return row ? rowToProfile(row) : null;
  }

  /**
   * Persists a 2026 developer, assigns/retains their permanent plot,
   * stores their assigned tower details, and mirrors to Supabase if configured.
   */
  async upsertDeveloperAndAssignTower(
    incoming: DeveloperProfile
  ): Promise<{ developer: DeveloperProfile; tower: TowerData }> {
    this.ensureSeeded();

    const existing = this.getDeveloperByUsername(incoming.username);
    const mergedDev: DeveloperProfile = {
      ...incoming,
      id: existing?.id ?? incoming.id,
      assignedPlotCode: existing?.assignedPlotCode ?? incoming.assignedPlotCode,
    };

    const allDevs = this.listAllDevelopers();
    const withoutSelf = allDevs.filter(
      (d) => d.username.toLowerCase() !== mergedDev.username.toLowerCase()
    );
    const updatedRoster = [...withoutSelf, mergedDev];

    const world = generateCityWorld({
      cityId: "global",
      developers: updatedRoster,
    });

    const tower = world.towers.find(
      (t) => t.developer.username.toLowerCase() === mergedDev.username.toLowerCase()
    );
    const plot = tower
      ? world.plots.find((p) => p.plotCode === tower.plotCode)
      : undefined;

    if (!tower || !plot) {
      throw new Error("Failed to allocate plot for developer tower.");
    }

    const persistedDev: DeveloperProfile = {
      ...mergedDev,
      assignedPlotCode: plot.plotCode,
    };
    tower.developer = persistedDev;

    this.persistWorldBatch([tower], [plot]);
    await mirrorTowerRecordToSupabase(persistedDev, tower, plot);

    return { developer: persistedDev, tower };
  }
}

let defaultRepo: CommitCityRepository | null = null;

export function getCommitCityRepository(): CommitCityRepository {
  if (!defaultRepo) {
    defaultRepo = new CommitCityRepository();
  }
  return defaultRepo;
}
