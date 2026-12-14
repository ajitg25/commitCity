-- Gitropolis resident avatars: signed-in GitHub users get their own avatar
-- walking around the 3D city, with an ephemeral status bubble and the social
-- links they want to exchange (LinkedIn, X, portfolio).
-- Anyone can read (the world renders avatars with the publishable key).
-- Only the server (secret key) writes, after validating the signed-in GitHub
-- author in /api/residents/me.

CREATE TABLE IF NOT EXISTS resident_profiles (
  github_user_id BIGINT PRIMARY KEY REFERENCES chat_authors(github_user_id) ON DELETE CASCADE,
  archetype TEXT NOT NULL DEFAULT 'builder',
  shirt_color TEXT NOT NULL DEFAULT '#60a5fa',
  hair_color TEXT NOT NULL DEFAULT '#3b2a20',
  skin_color TEXT NOT NULL DEFAULT '#e8b48a',
  status_emoji TEXT,
  status_text TEXT CHECK (status_text IS NULL OR char_length(status_text) <= 40),
  status_expires_at TIMESTAMPTZ,
  linkedin_url TEXT,
  x_handle TEXT,
  portfolio_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_resident_profiles_recent
  ON resident_profiles (updated_at DESC);

ALTER TABLE resident_profiles ENABLE ROW LEVEL SECURITY;

-- Public read so avatar state can stream to browsers (and realtime payloads
-- render without a join). No write policies: browsers cannot mutate avatars.
DROP POLICY IF EXISTS "Public read resident profiles" ON resident_profiles;
CREATE POLICY "Public read resident profiles" ON resident_profiles
  FOR SELECT TO anon, authenticated USING (true);

-- Push avatar changes to connected browsers so new residents appear live.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'resident_profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE resident_profiles;
  END IF;
END $$;
