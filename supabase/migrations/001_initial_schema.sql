-- Gitropolis 2026 Global World Schema (PostgreSQL)
-- Clean 3-table design: developers (profile + 2026 stats), plots (land), towers (assigned 3D tower).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS developers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  github_user_id BIGINT NOT NULL UNIQUE,
  github_username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  avatar_url TEXT NOT NULL,
  profile_url TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  primary_language TEXT NOT NULL DEFAULT 'Polyglot',
  top_repo TEXT NOT NULL DEFAULT '',
  public_commits INTEGER NOT NULL DEFAULT 0 CHECK (public_commits >= 0),
  streak_days INTEGER NOT NULL DEFAULT 1 CHECK (streak_days >= 0),
  data_quality TEXT NOT NULL CHECK (data_quality IN ('verified', 'estimated', 'mock')),
  data_note TEXT,
  calendar JSONB,
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plots (
  id TEXT PRIMARY KEY,
  ring INTEGER NOT NULL DEFAULT 0 CHECK (ring >= 0),
  district_type TEXT NOT NULL CHECK (district_type IN ('downtown', 'innovation', 'residential', 'skyline')),
  plot_number INTEGER NOT NULL CHECK (plot_number > 0),
  position_x DOUBLE PRECISION NOT NULL,
  position_z DOUBLE PRECISION NOT NULL,
  is_occupied BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS towers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  developer_id UUID NOT NULL UNIQUE REFERENCES developers(id) ON DELETE CASCADE,
  plot_id TEXT NOT NULL UNIQUE REFERENCES plots(id) ON DELETE RESTRICT,
  virtual_height DOUBLE PRECISION NOT NULL CHECK (virtual_height > 0),
  scene_height DOUBLE PRECISION NOT NULL CHECK (scene_height > 0),
  building_tier SMALLINT NOT NULL CHECK (building_tier BETWEEN 1 AND 5),
  appearance_seed BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast username search, leaderboard sorting, and foreign keys
CREATE INDEX IF NOT EXISTS idx_developers_username_lower ON developers (LOWER(github_username));
CREATE INDEX IF NOT EXISTS idx_developers_commits_desc ON developers (public_commits DESC);
CREATE INDEX IF NOT EXISTS idx_plots_ring_district ON plots (ring, district_type, is_occupied);
CREATE INDEX IF NOT EXISTS idx_towers_height_desc ON towers (virtual_height DESC);

-- Row Level Security: public read-only, server-only writes
ALTER TABLE developers ENABLE ROW LEVEL SECURITY;
ALTER TABLE plots ENABLE ROW LEVEL SECURITY;
ALTER TABLE towers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read developers" ON developers;
CREATE POLICY "Public read developers" ON developers
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read plots" ON plots;
CREATE POLICY "Public read plots" ON plots
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read towers" ON towers;
CREATE POLICY "Public read towers" ON towers
  FOR SELECT TO anon, authenticated USING (true);
