-- Track whether the upsell services have been paid by the client
ALTER TABLE clients ADD COLUMN IF NOT EXISTS upsell_payment_status text DEFAULT NULL;
