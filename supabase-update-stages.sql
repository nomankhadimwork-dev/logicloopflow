-- SalesPulse: rename frontseller pipeline stages + add new client fields
-- Run in your Supabase SQL editor

-- 1. Drop old constraint first so the renames below aren't blocked
alter table public.clients drop constraint if exists clients_stage_check;

-- 2. Migrate old stage values to new names
update public.clients set stage = 'no_contact'     where stage = 'lead';
update public.clients set stage = 'followup'       where stage = 'contacted';
update public.clients set stage = 'followup_later' where stage = 'quoted';

-- 3. Add new constraint
alter table public.clients add constraint clients_stage_check
  check (stage in (
    'no_contact', 'followup', 'followup_later',
    'ready_for_upsell',
    'upsell_in_progress', 'upsell_won', 'upsell_lost',
    'won', 'lost'
  ));

-- 3. Payment status (fully or partially paid)
alter table public.clients
  add column if not exists payment_status text
  check (payment_status in ('full', 'partial'));

-- 4. Lead quality
alter table public.clients
  add column if not exists lead_quality text
  check (lead_quality in ('good', 'average', 'bad'));

-- 5. Service notes (free-text, replaces services array)
alter table public.clients
  add column if not exists service_notes text default null;

-- 6. Paid amount (for partial payments — remaining = budget - paid_amount)
alter table public.clients
  add column if not exists paid_amount numeric(12,2) default null;
