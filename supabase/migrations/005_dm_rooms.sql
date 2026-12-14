-- Add direct-message room support and city-resident presence tracking.
-- DM rooms use the existing chat_messages table with room = 'dm:<userA>:<userB>'
-- (participants sorted alphabetically). The room constraint is widened to allow
-- the new prefix. City presence is tracked separately so avatars show online/offline.

-- Widen the room check to allow dm:<a>:<b> in addition to global and tower:<user>.
ALTER TABLE chat_messages DROP CONSTRAINT IF EXISTS chat_messages_room_check;
ALTER TABLE chat_messages ADD CONSTRAINT chat_messages_room_check
  CHECK (
    room = 'global'
    OR room ~ '^tower:[a-z0-9-]{1,39}$'
    OR room ~ '^dm:[a-z0-9-]{1,39}:[a-z0-9-]{1,39}$'
  );

-- Index DM rooms by participant so inbox queries stay fast.
CREATE INDEX IF NOT EXISTS idx_chat_messages_dm_room_time
  ON chat_messages (room, created_at DESC)
  WHERE room LIKE 'dm:%';

-- City presence: one row per active session, used to show who is in the city now.
-- Cleaned up server-side via the realtime heartbeat; browsers write through Supabase
-- Presence on the 'city-residents' channel instead of this table.
-- This migration just captures the design intent; no server table is needed because
-- Supabase Presence is ephemeral and lives only in the realtime server.
