-- ============================================================
-- Mock data: March & April 2026
-- Run in: Supabase Dashboard → SQL Editor
-- ============================================================

DO $$
DECLARE
  v_rep1     uuid;
  v_rep2     uuid;
  v_upseller uuid;
BEGIN

  -- Pick up to 2 existing frontsellereps
  SELECT id INTO v_rep1 FROM profiles WHERE role = 'frontseller' ORDER BY created_at LIMIT 1;
  SELECT id INTO v_rep2 FROM profiles WHERE role = 'frontseller' ORDER BY created_at OFFSET 1 LIMIT 1;
  SELECT id INTO v_upseller FROM profiles WHERE role = 'upseller'     ORDER BY created_at LIMIT 1;

  -- Fall back to rep1 if there is only one rep
  IF v_rep2 IS NULL THEN v_rep2 := v_rep1; END IF;

  IF v_rep1 IS NULL THEN
    RAISE EXCEPTION 'No frontseller profiles found. Create at least one frontseller account first.';
  END IF;

  -- ──────────────────────────────
  -- MARCH 2026
  -- ──────────────────────────────
  INSERT INTO clients
    (name, phone, email, budget, paid_amount, stage, payment_status,
     lead_quality, lead_source, service_notes, rep_id, created_at, updated_at)
  VALUES
    ('Alice Johnson',    '+1-555-201-0001', 'alice.j@example.com',     3500, NULL, 'ready_for_upsell', 'full',    'good',    'smm',  'Ebook formatting + cover design',   v_rep1, '2026-03-03 09:15:00+00', '2026-03-18 14:30:00+00'),
    ('Robert Davis',     '+1-555-201-0002', 'robert.d@example.com',    2800, NULL, 'ready_for_upsell', 'full',    'good',    'ppc',  'Basic publishing package',          v_rep2, '2026-03-05 10:20:00+00', '2026-03-20 11:00:00+00'),
    ('Maria Garcia',     '+1-555-201-0003', 'maria.g@example.com',     4000, 2000, 'followup',         'partial', 'average', 'smm',  'Premium editing package',           v_rep1, '2026-03-07 11:30:00+00', '2026-03-22 09:45:00+00'),
    ('James Wilson',     '+1-555-201-0004', 'james.w@example.com',     NULL, NULL, 'lost',              NULL,      'bad',    'cold', NULL,                                 v_rep2, '2026-03-08 08:00:00+00', '2026-03-10 16:00:00+00'),
    ('Emma Thompson',    '+1-555-201-0005', 'emma.t@example.com',      3200, NULL, 'ready_for_upsell', 'full',    'good',    'ppc',  'Cover design + marketing',          v_rep1, '2026-03-10 14:00:00+00', '2026-03-24 10:30:00+00'),
    ('Sarah Martinez',   '+1-555-201-0006', 'sarah.m@example.com',     NULL, NULL, 'followup',          NULL,     'average', 'other','Initial interest in ebook bundle',   v_rep2, '2026-03-12 09:00:00+00', '2026-03-19 15:00:00+00'),
    ('David Lee',        '+1-555-201-0007', 'david.l@example.com',     5000, 2500, 'ready_for_upsell', 'partial', 'good',    'smm',  'Full publishing suite',             v_rep1, '2026-03-13 13:30:00+00', '2026-03-27 11:00:00+00'),
    ('Lisa Anderson',    '+1-555-201-0008', 'lisa.a@example.com',      NULL, NULL, 'followup_later',    NULL,     'average', 'ppc',  NULL,                                 v_rep2, '2026-03-15 10:00:00+00', '2026-03-21 14:00:00+00'),
    ('Chris Taylor',     '+1-555-201-0009', 'chris.t@example.com',     NULL, NULL, 'lost',              NULL,      'bad',    'cold', NULL,                                 v_rep1, '2026-03-16 08:30:00+00', '2026-03-17 09:00:00+00'),
    ('Jessica White',    '+1-555-201-0010', 'jessica.w@example.com',   2200, NULL, 'ready_for_upsell', 'full',    'good',    'smm',  'Standard cover + formatting',       v_rep2, '2026-03-18 11:00:00+00', '2026-03-29 13:00:00+00'),
    ('Kevin Harris',     '+1-555-201-0011', 'kevin.h@example.com',     NULL, NULL, 'no_contact',        NULL,     'average', 'ppc',  NULL,                                 v_rep1, '2026-03-20 09:00:00+00', '2026-03-20 09:00:00+00'),
    ('Amanda Clark',     '+1-555-201-0012', 'amanda.c@example.com',    3800, 1900, 'followup',         'partial', 'good',    'smm',  'Ebook + print edition bundle',      v_rep2, '2026-03-22 14:00:00+00', '2026-03-28 16:00:00+00'),
    ('Brandon Mitchell', '+1-555-201-0013', 'brandon.m@example.com',   NULL, NULL, 'followup_later',    NULL,     'average', 'cold', NULL,                                 v_rep1, '2026-03-25 10:30:00+00', '2026-03-30 11:00:00+00');

  -- ──────────────────────────────
  -- APRIL 2026
  -- ──────────────────────────────
  INSERT INTO clients
    (name, phone, email, budget, paid_amount, stage, payment_status,
     lead_quality, lead_source, service_notes, rep_id, created_at, updated_at)
  VALUES
    ('Daniel Robinson',   '+1-555-401-0001', 'daniel.r@example.com',    3800, NULL, 'ready_for_upsell', 'full',    'good',    'smm',  'Premium publishing package',        v_rep1, '2026-04-02 09:00:00+00', '2026-04-18 14:00:00+00'),
    ('Ashley Lewis',      '+1-555-401-0002', 'ashley.l@example.com',    2900, NULL, 'ready_for_upsell', 'full',    'good',    'ppc',  'Basic ebook + cover',               v_rep2, '2026-04-03 10:30:00+00', '2026-04-20 11:30:00+00'),
    ('Matthew Walker',    '+1-555-401-0003', 'matthew.w@example.com',   4500, 2250, 'ready_for_upsell', 'partial', 'good',    'smm',  'Full publishing suite',             v_rep1, '2026-04-05 11:00:00+00', '2026-04-22 09:00:00+00'),
    ('Stephanie Hall',    '+1-555-401-0004', 'stephanie.h@example.com', NULL, NULL, 'followup',          NULL,     'average', 'cold', NULL,                                 v_rep2, '2026-04-07 08:30:00+00', '2026-04-14 10:00:00+00'),
    ('Ryan Allen',        '+1-555-401-0005', 'ryan.a@example.com',      3100, NULL, 'ready_for_upsell', 'full',    'good',    'ppc',  'Standard cover + marketing',        v_rep1, '2026-04-08 14:00:00+00', '2026-04-23 15:00:00+00'),
    ('Lauren Young',      '+1-555-401-0006', 'lauren.y@example.com',    NULL, NULL, 'followup_later',    NULL,     'average', 'smm',  NULL,                                 v_rep2, '2026-04-09 09:30:00+00', '2026-04-16 11:00:00+00'),
    ('Brandon Hernandez', '+1-555-401-0007', 'brandon.h@example.com',   NULL, NULL, 'no_contact',        NULL,     'average', 'smm',  NULL,                                 v_rep1, '2026-04-10 10:00:00+00', '2026-04-10 10:00:00+00'),
    ('Michelle King',     '+1-555-401-0008', 'michelle.k@example.com',  3500, 1750, 'followup',         'partial', 'good',    'ppc',  'Ebook formatting bundle',           v_rep2, '2026-04-12 11:00:00+00', '2026-04-25 14:00:00+00'),
    ('Tyler Wright',      '+1-555-401-0009', 'tyler.w@example.com',     NULL, NULL, 'lost',              NULL,      'bad',    'cold', NULL,                                 v_rep1, '2026-04-13 08:00:00+00', '2026-04-14 09:30:00+00'),
    ('Nicole Scott',      '+1-555-401-0010', 'nicole.s@example.com',    2700, NULL, 'ready_for_upsell', 'full',    'good',    'smm',  'Cover design + formatting',         v_rep2, '2026-04-15 13:00:00+00', '2026-04-27 10:00:00+00'),
    ('Austin Green',      '+1-555-401-0011', 'austin.g@example.com',    NULL, NULL, 'followup',          NULL,     'average', 'ppc',  NULL,                                 v_rep1, '2026-04-17 09:00:00+00', '2026-04-24 11:00:00+00'),
    ('Samantha Adams',    '+1-555-401-0012', 'samantha.a@example.com',  6000, 3000, 'ready_for_upsell', 'partial', 'good',    'smm',  'Premium full suite package',        v_rep2, '2026-04-18 14:30:00+00', '2026-04-28 16:00:00+00'),
    ('Jordan Baker',      '+1-555-401-0013', 'jordan.b@example.com',    NULL, NULL, 'followup_later',    NULL,     'average', 'other',NULL,                                 v_rep1, '2026-04-21 10:00:00+00', '2026-04-26 14:00:00+00'),
    ('Megan Turner',      '+1-555-401-0014', 'megan.t@example.com',     4200, NULL, 'ready_for_upsell', 'full',    'good',    'ppc',  'Standard publishing package',       v_rep2, '2026-04-23 11:30:00+00', '2026-04-29 13:00:00+00'),
    ('Ethan Phillips',    '+1-555-401-0015', 'ethan.p@example.com',     NULL, NULL, 'lost',              NULL,      'bad',    'cold', NULL,                                 v_rep1, '2026-04-25 08:00:00+00', '2026-04-26 09:00:00+00');

  -- ──────────────────────────────
  -- UPSELL PIPELINE (April)
  -- only inserted if an upseller account exists
  -- ──────────────────────────────
  IF v_upseller IS NOT NULL THEN
    INSERT INTO clients
      (name, phone, email, budget, paid_amount, stage, payment_status,
       lead_quality, lead_source, service_notes, rep_id, upseller_id, created_at, updated_at)
    VALUES
      ('Patricia Moore',  '+1-555-401-0016', 'patricia.m@example.com', 4800, NULL, 'upsell_in_progress', NULL, 'good', 'smm', 'Audiobook production + marketing', v_rep1, v_upseller, '2026-04-10 09:00:00+00', '2026-04-28 11:00:00+00'),
      ('Gregory Evans',   '+1-555-401-0017', 'gregory.e@example.com',  5500, NULL, 'upsell_won',         'full','good', 'ppc', 'Enhanced cover + print upgrade',   v_rep2, v_upseller, '2026-04-12 10:00:00+00', '2026-04-30 14:00:00+00');
  END IF;

  RAISE NOTICE 'Done — 13 clients added for March 2026, 15–17 for April 2026.';
END $$;
