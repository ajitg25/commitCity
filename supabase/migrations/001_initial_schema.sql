-- CommitCity Initial Database Schema (PostgreSQL + PostGIS)
-- Note: Keep sensitive/personal fields out of public tables; store only public GitHub metadata
-- and city-level virtual coordinates.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS developers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  github_user_id BIGINT NOT NULL UNIQUE,
  github_username TEXT NOT NULL UNIQUE,
  display_name TEXT,
  avatar_url TEXT NOT NULL,
  profile_url TEXT NOT NULL,
  primary_language TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  country_code CHAR(3) NOT NULL,
  seed INTEGER NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  location GEOGRAPHY(Point, 4326),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS districts (
  id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  district_type TEXT NOT NULL CHECK (district_type IN ('downtown', 'innovation', 'residential', 'skyline')),
  seed BIGINT NOT NULL,
  UNIQUE (city_id, district_type)
);

CREATE TABLE IF NOT EXISTS plots (
  id TEXT PRIMARY KEY,
  district_id TEXT NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
  plot_number INTEGER NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location GEOGRAPHY(Point, 4326),
  position_x DOUBLE PRECISION NOT NULL,
  position_z DOUBLE PRECISION NOT NULL,
  is_occupied BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (district_id, plot_number)
);

CREATE TABLE IF NOT EXISTS towers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  developer_id UUID NOT NULL REFERENCES developers(id) ON DELETE CASCADE,
  plot_id TEXT NOT NULL REFERENCES plots(id) ON DELETE RESTRICT,
  year INTEGER NOT NULL DEFAULT 2026,
  height DOUBLE PRECISION NOT NULL,
  building_type SMALLINT NOT NULL CHECK (building_type BETWEEN 1 AND 5),
  appearance_seed BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (developer_id, year),
  UNIQUE (plot_id, year)
);

CREATE TABLE IF NOT EXISTS yearly_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  developer_id UUID NOT NULL REFERENCES developers(id) ON DELETE CASCADE,
  year INTEGER NOT NULL DEFAULT 2026,
  public_commits INTEGER NOT NULL DEFAULT 0 CHECK (public_commits >= 0),
  data_quality TEXT NOT NULL CHECK (data_quality IN ('verified', 'estimated', 'mock')),
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (developer_id, year)
);

CREATE TABLE IF NOT EXISTS sync_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  developer_id UUID NOT NULL REFERENCES developers(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_developers_username_lower ON developers (LOWER(github_username));
CREATE INDEX IF NOT EXISTS idx_plots_district_unoccupied ON plots (district_id, is_occupied);
CREATE INDEX IF NOT EXISTS idx_towers_year_height ON towers (year, height DESC);
CREATE INDEX IF NOT EXISTS idx_yearly_stats_year_commits ON yearly_stats (year, public_commits DESC);
CREATE INDEX IF NOT EXISTS idx_cities_location ON cities USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_plots_location ON plots USING GIST (location);
