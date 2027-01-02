-- Preview customers use a separate credential from the Google owner session.
-- Only the digest of a single-use link or a short-lived browser cookie is retained.
CREATE TABLE shop_portal_access (
  digest text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('link','session')),
  email text NOT NULL,
  shop text NOT NULL DEFAULT '',
  billing_key text NOT NULL DEFAULT '',
  expires_ms bigint NOT NULL,
  CHECK ((shop = '') = (billing_key = ''))
);
CREATE INDEX shop_portal_expiry ON shop_portal_access(expires_ms);
CREATE INDEX shop_portal_contact ON shop_portal_access(email, shop);
