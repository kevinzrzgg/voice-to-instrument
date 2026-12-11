-- Browser and Worker analytics events (owner-accounts.md, Analytics).
-- id is evt_ + 16 hex for a browser event, evs_ + 16 hex for a Worker event.
-- occurred_at is ISO-8601; props is JSON. The live table already uses this shape.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT NOT NULL DEFAULT '{}',
  ip_hash TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT
);
CREATE INDEX IF NOT EXISTS shipsite_events_name_at ON shipsite_events (name, occurred_at);
