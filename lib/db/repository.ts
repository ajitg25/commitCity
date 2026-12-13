import type { DatabaseSync } from "node:sqlite";
import { getCityConfig } from "@/constants/cities";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { MemoryTTLCache } from "@/lib/cache/memoryCache";
import { tryGetSqliteDatabase } from "@/lib/db/sqliteStore";
import { TemporarilyUnavailableError } from "@/lib/errors";
import {
  deleteDeveloperFromSupabase,
  getDeveloperByUsernameFromSupabase,
  isSupabaseConfigured,
  listDevelopersFromSupabase,
  upsertBatchToSupabase,
} from "@/lib/db/supabaseStore";
import type { PlotData } from "@/types/city";
import type {
  ContributionDay,
  DeveloperProfile,
  TowerData,
} from "@/types/developer";

/**
 * Runs a Supabase read with one retry. Failures are logged and thrown: serving
 * fallback data instead would make real developers look like they don't exist.
 */
async function readRemote<T>(label: string, read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (firstError) {
    console.warn(`[Gitropolis][DB] ${label} failed, retrying once.`, firstError);
    try {
      return await read();
    } catch (err) {
      console.error(`[Gitropolis][DB] ${label} failed after retry.`, err);
      throw new TemporarilyUnavailableError(`Database unavailable (${label}).`, { cause: err });
    }
  }
}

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
  created_at?: string;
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
    joinedAt: row.created_at,
  };
}

/**
 * Primary Gitropolis database repository.
 * - Uses Supabase PostgreSQL directly as the primary read/write database whenever
 *   `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SECRET_KEY` are configured.
 * - Falls back to local SQLite (`node:sqlite`) when Supabase is unconfigured or
 *   when instantiated with a custom test DB path (`:memory:`).
 */
export class GitropolisRepository {
  private db: DatabaseSync | null = null;
  private dbAttempted = false;
  private readonly customDbPath?: string;
  private useRemoteSupabase: boolean;
  private memoryRoster: DeveloperProfile[] = [];
  private remoteRosterCache = new MemoryTTLCache<DeveloperProfile[]>(30_000);
  private inflightRemoteRoster: Promise<DeveloperProfile[]> | null = null;

  constructor(customDbPath?: string) {
    this.customDbPath = customDbPath;
    this.useRemoteSupabase = !customDbPath && isSupabaseConfigured();
  }

  private getLocalDb(): DatabaseSync | null {
    if (!this.dbAttempted) {
      this.dbAttempted = true;
      this.db = tryGetSqliteDatabase(this.customDbPath);
    }
    return this.db;
  }

  private persistLocalBatch(
    db: DatabaseSync,
    towers: TowerData[],
    plots: PlotData[]
  ): void {
    const plotByCode = new Map(plots.map((p) => [p.plotCode, p]));
    const now = new Date().toISOString();

    const insertDev = db.prepare(`
      INSERT OR REPLACE INTO developers (
        id, github_user_id, github_username, display_name, avatar_url,
        profile_url, bio, primary_language, top_repo, public_commits,
        streak_days, data_quality, data_note, calendar_json, last_synced_at,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertPlot = db.prepare(`
      INSERT OR REPLACE INTO plots (
        id, ring, district_type, plot_number, position_x, position_z, is_occupied
      ) VALUES (?, ?, ?, ?, ?, ?, 1)
    `);

    const insertTower = db.prepare(`
      INSERT OR REPLACE INTO towers (
        id, developer_id, plot_id, virtual_height, scene_height,
        building_tier, appearance_seed, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec("BEGIN");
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
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  async listAllDevelopers(): Promise<DeveloperProfile[]> {
    if (this.useRemoteSupabase) {
      const cached = this.remoteRosterCache.get("all");
      if (cached) return cached;
      if (this.inflightRemoteRoster) return this.inflightRemoteRoster;

      this.inflightRemoteRoster = readRemote("list developers", async () => {
        const remote = await listDevelopersFromSupabase();
        if (!remote) throw new Error("Supabase is not configured.");
        this.remoteRosterCache.set("all", remote);
        return remote;
      }).finally(() => {
        this.inflightRemoteRoster = null;
      });

      return this.inflightRemoteRoster;
    }

    const db = this.getLocalDb();
    if (!db) {
      return [...this.memoryRoster];
    }

    const rows = db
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

  async getDeveloperByUsername(username: string): Promise<DeveloperProfile | null> {
    const cleaned = username.trim().replace(/^@/, "");

    if (this.useRemoteSupabase) {
      return readRemote(`find @${cleaned}`, () =>
        getDeveloperByUsernameFromSupabase(cleaned)
      );
    }

    const db = this.getLocalDb();
    if (!db) {
      return (
        this.memoryRoster.find(
          (d) => d.username.toLowerCase() === cleaned.toLowerCase()
        ) ?? null
      );
    }

    const row = db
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

  /** Removes a developer (and tower/plot) from every active store. */
  async deleteDeveloper(dev: DeveloperProfile): Promise<void> {
    if (this.useRemoteSupabase) {
      await deleteDeveloperFromSupabase(dev.githubUserId, dev.assignedPlotCode);
      this.remoteRosterCache = new MemoryTTLCache<DeveloperProfile[]>(30_000);
    }
    const db = this.getLocalDb();
    if (db && (!this.useRemoteSupabase || this.customDbPath)) {
      db.prepare("DELETE FROM towers WHERE developer_id = ?").run(dev.id);
      db.prepare("DELETE FROM developers WHERE id = ?").run(dev.id);
      if (dev.assignedPlotCode) {
        db.prepare("DELETE FROM plots WHERE id = ?").run(dev.assignedPlotCode);
      }
    }
    this.memoryRoster = this.memoryRoster.filter((d) => d.id !== dev.id);
  }

  /**
   * Persists a 2026 developer, assigns/retains their permanent plot,
   * and writes their tower directly to Supabase PostgreSQL (and local SQLite cache).
   */
  async upsertDeveloperAndAssignTower(
    incoming: DeveloperProfile
  ): Promise<{ developer: DeveloperProfile; tower: TowerData }> {
    const existing = await this.getDeveloperByUsername(incoming.username);
    const mergedDev: DeveloperProfile = {
      ...incoming,
      id: existing?.id ?? incoming.id,
      assignedPlotCode: existing?.assignedPlotCode ?? incoming.assignedPlotCode,
    };

    const allDevs = await this.listAllDevelopers();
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

    if (this.useRemoteSupabase) {
      const result = await upsertBatchToSupabase([tower], [plot]);
      if (!result.ok && result.error) {
        throw new Error(`Supabase persistence failed: ${result.error}`);
      }
      this.remoteRosterCache = new MemoryTTLCache<DeveloperProfile[]>(30_000);
    }

    const db = this.getLocalDb();
    if (db && (!this.useRemoteSupabase || this.customDbPath)) {
      this.persistLocalBatch(db, [tower], [plot]);
    } else if (!this.useRemoteSupabase) {
      const roster = this.memoryRoster.filter(
        (d) => d.username.toLowerCase() !== persistedDev.username.toLowerCase()
      );
      roster.push(persistedDev);
      roster.sort(
        (a, b) =>
          b.publicCommits - a.publicCommits ||
          a.username.localeCompare(b.username)
      );
      this.memoryRoster = roster;
    }

    return { developer: persistedDev, tower };
  }
}

let defaultRepo: GitropolisRepository | null = null;

export function getGitropolisRepository(): GitropolisRepository {
  if (!defaultRepo) {
    defaultRepo = new GitropolisRepository();
  }
  return defaultRepo;
}
