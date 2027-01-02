-- Only the owner can issue a short-lived pass for a signed-out booking test.
ALTER TABLE shop_owner ADD COLUMN booking_trial jsonb;
