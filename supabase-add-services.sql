-- SalesPulse: add services columns
-- Run this in your Supabase SQL editor

alter table public.clients
  add column if not exists services text[] default null;

alter table public.clients
  add column if not exists upsell_services text[] default null;
