-- One guestbook note per GitHub user per tower. The global chat stays unlimited.
-- The API already checks this; the index makes it impossible to bypass.
CREATE UNIQUE INDEX IF NOT EXISTS uniq_guestbook_note_per_author
  ON chat_messages (room, author_github_id)
  WHERE room LIKE 'tower:%';
