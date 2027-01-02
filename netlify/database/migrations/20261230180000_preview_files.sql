CREATE TABLE shop_calibrations (
  file_id uuid PRIMARY KEY,
  visit text NOT NULL REFERENCES shop_appointments(id),
  payload text NOT NULL
);
CREATE INDEX shop_calibrations_visit ON shop_calibrations(visit);
CREATE TABLE shop_sample_mail (
  sample text PRIMARY KEY,
  status text NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);
