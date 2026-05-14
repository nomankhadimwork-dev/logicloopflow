-- ============================================================
-- SalesPulse: 3-role migration
-- Run this in your Supabase SQL editor
-- ============================================================

-- 1. Update role values on profiles
alter table public.profiles
  drop constraint if exists profiles_role_check;

-- Rename existing 'rep' values to 'frontseller'
update public.profiles set role = 'frontseller' where role = 'rep';

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('admin', 'frontseller', 'upseller'));

-- 2. Add upseller_id to clients (who claimed it for upsell)
alter table public.clients
  add column if not exists upseller_id uuid references public.profiles(id);

-- 3. Expand stage values
alter table public.clients
  drop constraint if exists clients_stage_check;

alter table public.clients
  add constraint clients_stage_check
  check (stage in (
    'lead', 'contacted', 'quoted',
    'ready_for_upsell',
    'upsell_in_progress', 'upsell_won', 'upsell_lost',
    'won', 'lost'
  ));

-- 4. Security definer helpers (replace old ones)
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_upseller()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'upseller');
$$;

create or replace function public.get_my_role()
returns text language sql security definer stable set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

-- 5. Profiles policies (allow admin to update any row)
drop policy if exists "Profiles: read own or admin reads all" on public.profiles;
drop policy if exists "Profiles: update own" on public.profiles;

create policy "Profiles: read own or admin reads all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Profiles: update own or admin updates all"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin());

-- 6. Clients policies (role-based visibility)
drop policy if exists "Clients: rep owns or admin sees all" on public.clients;
drop policy if exists "Clients: rep inserts own" on public.clients;
drop policy if exists "Clients: rep updates own or admin updates all" on public.clients;
drop policy if exists "Clients: rep deletes own or admin deletes all" on public.clients;
drop policy if exists "Clients: access by role" on public.clients;
drop policy if exists "Clients: frontseller inserts own" on public.clients;
drop policy if exists "Clients: update by role" on public.clients;
drop policy if exists "Clients: delete by role" on public.clients;

create policy "Clients: access by role"
  on public.clients for select
  using (
    public.is_admin()
    or rep_id = auth.uid()
    or (
      public.is_upseller()
      and stage in ('ready_for_upsell','upsell_in_progress','upsell_won','upsell_lost')
    )
  );

create policy "Clients: frontseller inserts own"
  on public.clients for insert
  with check (rep_id = auth.uid());

create policy "Clients: update by role"
  on public.clients for update
  using (
    public.is_admin()
    or rep_id = auth.uid()
    or (
      public.is_upseller()
      and stage in ('ready_for_upsell','upsell_in_progress','upsell_won','upsell_lost')
    )
  );

create policy "Clients: delete by role"
  on public.clients for delete
  using (public.is_admin() or rep_id = auth.uid());

-- 7. Add upseller_id to quotes (needed before policies below reference it)
alter table public.quotes
  add column if not exists upseller_id uuid references public.profiles(id);

-- Quotes & items policies (same logic — upseller can access upsell-stage clients)
drop policy if exists "Quotes: rep owns or admin sees all" on public.quotes;
drop policy if exists "Quotes: rep inserts own" on public.quotes;
drop policy if exists "Quotes: rep updates own or admin updates all" on public.quotes;
drop policy if exists "Quotes: rep deletes own or admin deletes all" on public.quotes;

create policy "Quotes: access by role"
  on public.quotes for select
  using (
    public.is_admin()
    or rep_id = auth.uid()
    or upseller_id = auth.uid()
    or exists (
      select 1 from public.clients c
      where c.id = client_id
        and public.is_upseller()
        and c.stage in ('ready_for_upsell','upsell_in_progress','upsell_won','upsell_lost')
    )
  );

create policy "Quotes: insert own"
  on public.quotes for insert
  with check (
    rep_id = auth.uid()
    or upseller_id = auth.uid()
    or public.is_admin()
  );

create policy "Quotes: update by role"
  on public.quotes for update
  using (
    public.is_admin()
    or rep_id = auth.uid()
    or upseller_id = auth.uid()
  );

create policy "Quotes: delete by role"
  on public.quotes for delete
  using (
    public.is_admin()
    or rep_id = auth.uid()
    or upseller_id = auth.uid()
  );

-- 8. Update trigger to read role from signup metadata
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'role', 'frontseller')
  );
  return new;
end;
$$ language plpgsql security definer;
