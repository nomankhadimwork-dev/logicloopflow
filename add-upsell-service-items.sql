-- Replace flat upsell_services text[] with structured items (service description + amount)
ALTER TABLE clients ADD COLUMN IF NOT EXISTS upsell_service_items jsonb DEFAULT NULL;
