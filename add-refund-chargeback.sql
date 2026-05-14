-- Add refund and chargeback columns to clients table
ALTER TABLE clients ADD COLUMN IF NOT EXISTS refund_amount     numeric DEFAULT NULL;
ALTER TABLE clients ADD COLUMN IF NOT EXISTS chargeback_amount numeric DEFAULT NULL;
