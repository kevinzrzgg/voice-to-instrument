-- Live shipsite_events was created before sid. The events insert binds sid.
ALTER TABLE shipsite_events ADD COLUMN sid TEXT;
