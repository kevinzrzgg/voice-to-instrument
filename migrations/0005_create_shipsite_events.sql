-- The site's event record: every visit and key action, written at the moment
-- it happens. Client events get ids of "evt_" + 16 hex; the Worker's own
-- checkout/purchase events get "evs_" + 16 hex.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT NOT NULL DEFAULT '{}',
  ip_hash TEXT,
  occurred_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS shipsite_events_occurred ON shipsite_events (occurred_at);
CREATE INDEX IF NOT EXISTS shipsite_events_ip ON shipsite_events (ip_hash, occurred_at);
