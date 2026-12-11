-- Gitropolis chat: one global city chat plus a guestbook on every tower.
-- Anyone can read. Only the server (secret key) writes, after checking the
-- signed-in GitHub user, account age and rate limits in /api/chat.

-- One row per GitHub account that has signed in to chat.
CREATE TABLE IF NOT EXISTS chat_authors (
  github_user_id BIGINT PRIMARY KEY,
  auth_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  github_username TEXT NOT NULL,
  avatar_url TEXT NOT NULL,
  github_created_at TIMESTAMPTZ,
  is_banned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- room is 'global' or 'tower:<lowercase github username>'.
-- Author name and avatar are copied onto each message so realtime payloads
-- can be shown without a join.
CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room TEXT NOT NULL CHECK (room = 'global' OR room ~ '^tower:[a-z0-9-]{1,39}$'),
  author_github_id BIGINT NOT NULL REFERENCES chat_authors(github_user_id) ON DELETE CASCADE,
  author_username TEXT NOT NULL,
  author_avatar_url TEXT NOT NULL,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_room_time
  ON chat_messages (room, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_author_time
  ON chat_messages (author_github_id, created_at DESC);

ALTER TABLE chat_authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Messages are public to read (needed for realtime with the publishable key).
-- No insert/update/delete policies: browsers cannot write directly.
DROP POLICY IF EXISTS "Public read chat messages" ON chat_messages;
CREATE POLICY "Public read chat messages" ON chat_messages
  FOR SELECT TO anon, authenticated USING (true);

-- chat_authors has no policies, so only the server can read or write it.

-- Push new and deleted messages to connected browsers.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'chat_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
  END IF;
END $$;
