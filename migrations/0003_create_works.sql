CREATE TABLE IF NOT EXISTS works (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  instrument TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL,
  r2_key_recording TEXT,
  r2_key_render TEXT,
  idempotency_key TEXT UNIQUE,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS works_user_id ON works (user_id);
