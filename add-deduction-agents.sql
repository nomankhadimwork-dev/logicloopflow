-- Add agent attribution columns so refund/chargeback can be assigned to frontseller or upseller
ALTER TABLE clients ADD COLUMN IF NOT EXISTS refund_agent     text DEFAULT NULL;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS chargeback_agent text DEFAULT NULL;
