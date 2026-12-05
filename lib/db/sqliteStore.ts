import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";

const require = createRequire(import.meta.url);

let singletonDb: DatabaseSyncType | null = null;
let initializedPath: string | null = null;

function resolveDefaultDbPath(): string {
  // Vercel and AWS Lambda mount the deployment bundle read-only; /tmp is writable.
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "gitropolis.db");
  }
  return path.join(process.cwd(), ".data", "gitropolis.db");
}

function loadDatabaseSync(): typeof DatabaseSyncType {
  const sqliteMod = require("node:sqlite") as {
    DatabaseSync: typeof DatabaseSyncType;
  };
  return sqliteMod.DatabaseSync;
}

function applySchema(db: DatabaseSyncType): void {
  // Migrate cleanly if older 5-table schema exists without public_commits on developers
  const cols = db
    .prepare("PRAGMA table_info(developers)")
    .all() as Array<{ name: string }>;
  if (cols.length > 0 && !cols.some((c) => c.name === "public_commits")) {
    db.exec(`
      DROP TABLE IF EXISTS sync_jobs;
      DROP TABLE IF EXISTS yearly_stats;
      DROP TABLE IF EXISTS towers;
      DROP TABLE IF EXISTS plots;
      DROP TABLE IF EXISTS developers;
    `);
  }

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS developers (
      id TEXT PRIMARY KEY,
      github_user_id INTEGER NOT NULL UNIQUE,
      github_username TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      avatar_url TEXT NOT NULL,
      profile_url TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      primary_language TEXT NOT NULL DEFAULT 'Polyglot',
      top_repo TEXT NOT NULL DEFAULT '',
      public_commits INTEGER NOT NULL DEFAULT 0,
      streak_days INTEGER NOT NULL DEFAULT 1,
      data_quality TEXT NOT NULL DEFAULT 'mock',
      data_note TEXT,
      calendar_json TEXT,
      last_synced_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS plots (
      id TEXT PRIMARY KEY,
      ring INTEGER NOT NULL DEFAULT 0,
      district_type TEXT NOT NULL,
      plot_number INTEGER NOT NULL,
      position_x REAL NOT NULL,
      position_z REAL NOT NULL,
      is_occupied INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS towers (
      id TEXT PRIMARY KEY,
      developer_id TEXT NOT NULL UNIQUE REFERENCES developers(id) ON DELETE CASCADE,
      plot_id TEXT NOT NULL UNIQUE REFERENCES plots(id) ON DELETE RESTRICT,
      virtual_height REAL NOT NULL,
      scene_height REAL NOT NULL,
      building_tier INTEGER NOT NULL,
      appearance_seed INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_developers_username_nocase
      ON developers (github_username COLLATE NOCASE);
    CREATE INDEX IF NOT EXISTS idx_developers_commits_desc
      ON developers (public_commits DESC);
  `);
}

export function getSqliteDatabase(customPath?: string): DatabaseSyncType {
  const DatabaseSync = loadDatabaseSync();
  const targetPath = customPath ?? resolveDefaultDbPath();

  if (customPath) {
    if (customPath !== ":memory:") {
      fs.mkdirSync(path.dirname(customPath), { recursive: true });
    }
    const db = new DatabaseSync(customPath);
    applySchema(db);
    return db;
  }

  if (singletonDb && initializedPath === targetPath) {
    return singletonDb;
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  singletonDb = new DatabaseSync(targetPath);
  initializedPath = targetPath;
  applySchema(singletonDb);
  return singletonDb;
}

/**
 * Attempts to open SQLite gracefully; returns null if `node:sqlite` or
 * writable storage is unavailable in the current serverless runtime.
 */
export function tryGetSqliteDatabase(
  customPath?: string
): DatabaseSyncType | null {
  try {
    return getSqliteDatabase(customPath);
  } catch {
    return null;
  }
}
