-- Separate the two consents. Only the owner session can generate test mail.
ALTER TABLE shop_owner ADD COLUMN gmail_refresh text;
CREATE TABLE shop_mail (
  mail_key text PRIMARY KEY,
  appointment_id text NOT NULL REFERENCES shop_appointments(id),
  audience text NOT NULL CHECK (audience IN ('owner','customer')),
  kind text NOT NULL,
  due_ms bigint NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  status text NOT NULL CHECK (
    (audience='customer' AND status='preview') OR
    (audience='owner' AND status IN ('queued','sending','accepted','failed','unknown','retired'))
  ),
  attempted_at timestamptz
);
CREATE INDEX shop_mail_visit ON shop_mail(appointment_id, due_ms);
