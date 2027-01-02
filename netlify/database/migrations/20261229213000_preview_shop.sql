-- Applied independently to the deploy preview branch.
CREATE TABLE shop_access (
  sid_hash text PRIMARY KEY,
  google_sub text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE shop_owner (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  google_sub text,
  calendar_id text,
  encrypted_refresh text,
  hours jsonb NOT NULL DEFAULT '{"open":9,"close":17,"duration":2,"blocked":[]}',
  codes jsonb NOT NULL DEFAULT '[{"code":"DEMO100","active":true,"uses":0}]',
  version integer NOT NULL DEFAULT 0
);
INSERT INTO shop_owner(singleton) VALUES (true);
CREATE TABLE shop_appointments (
  id text PRIMARY KEY,
  record jsonb NOT NULL CHECK (jsonb_typeof(record)='object' AND record->>'id'=id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE shop_sync (
  id text PRIMARY KEY REFERENCES shop_appointments(id),
  operation text NOT NULL CHECK (operation IN ('put','delete'))
);
