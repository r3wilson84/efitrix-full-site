-- New preview inquiries are independent of appointment records and mail.
CREATE TABLE shop_inquiries (
  id text PRIMARY KEY,
  received_at timestamptz NOT NULL DEFAULT now(),
  message jsonb NOT NULL CHECK (jsonb_typeof(message)='object'),
  status text NOT NULL DEFAULT 'New' CHECK (status IN ('New','In progress','Closed')),
  draft text NOT NULL DEFAULT '' CHECK (length(draft)<=3000),
  revision integer NOT NULL DEFAULT 0
);
CREATE INDEX shop_inquiries_received ON shop_inquiries(received_at DESC);
