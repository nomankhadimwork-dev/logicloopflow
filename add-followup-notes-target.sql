-- Add follow-up date, notes log, handoff note to clients
ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS followup_date date DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS notes_log jsonb DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS handoff_note text DEFAULT NULL;

-- Add monthly revenue target to profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS monthly_target numeric DEFAULT NULL;
