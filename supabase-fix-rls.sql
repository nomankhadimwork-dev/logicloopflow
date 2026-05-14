-- Fix: infinite recursion in RLS policies
-- Run this in your Supabase SQL editor

-- 1. Security definer function — reads role without triggering RLS
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- 2. Drop the recursive policies
drop policy if exists "Profiles: read own or admin reads all" on public.profiles;
drop policy if exists "Clients: rep owns or admin sees all" on public.clients;
drop policy if exists "Clients: rep updates own or admin updates all" on public.clients;
drop policy if exists "Clients: rep deletes own or admin deletes all" on public.clients;
drop policy if exists "Quotes: rep owns or admin sees all" on public.quotes;
drop policy if exists "Quotes: rep updates own or admin updates all" on public.quotes;
drop policy if exists "Quotes: rep deletes own or admin deletes all" on public.quotes;
drop policy if exists "Quote items: via quote access" on public.quote_items;
drop policy if exists "Quote items: rep updates via own quote or admin" on public.quote_items;
drop policy if exists "Quote items: rep deletes via own quote or admin" on public.quote_items;

-- 3. Recreate policies using the non-recursive function
create policy "Profiles: read own or admin reads all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Clients: rep owns or admin sees all"
  on public.clients for select
  using (rep_id = auth.uid() or public.is_admin());

create policy "Clients: rep updates own or admin updates all"
  on public.clients for update
  using (rep_id = auth.uid() or public.is_admin());

create policy "Clients: rep deletes own or admin deletes all"
  on public.clients for delete
  using (rep_id = auth.uid() or public.is_admin());

create policy "Quotes: rep owns or admin sees all"
  on public.quotes for select
  using (rep_id = auth.uid() or public.is_admin());

create policy "Quotes: rep updates own or admin updates all"
  on public.quotes for update
  using (rep_id = auth.uid() or public.is_admin());

create policy "Quotes: rep deletes own or admin deletes all"
  on public.quotes for delete
  using (rep_id = auth.uid() or public.is_admin());

create policy "Quote items: via quote access"
  on public.quote_items for select
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id and (q.rep_id = auth.uid() or public.is_admin())
    )
  );

create policy "Quote items: rep updates via own quote or admin"
  on public.quote_items for update
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id and (q.rep_id = auth.uid() or public.is_admin())
    )
  );

create policy "Quote items: rep deletes via own quote or admin"
  on public.quote_items for delete
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id and (q.rep_id = auth.uid() or public.is_admin())
    )
  );
