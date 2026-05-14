-- Run this in your Supabase SQL editor

-- Profiles table (extends auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null default '',
  role text not null default 'rep' check (role in ('admin', 'rep')),
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

-- Admins can read all profiles, users can read their own
create policy "Profiles: read own or admin reads all"
  on public.profiles for select
  using (
    auth.uid() = id
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Profiles: insert own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Profiles: update own"
  on public.profiles for update
  using (auth.uid() = id);

-- Clients table
create table public.clients (
  id uuid default gen_random_uuid() primary key,
  rep_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  phone text not null default '',
  email text not null default '',
  company text,
  budget numeric(12,2),
  stage text not null default 'lead' check (stage in ('lead','contacted','quoted','won','lost')),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.clients enable row level security;

-- Reps can only see/edit their own clients; admins see all
create policy "Clients: rep owns or admin sees all"
  on public.clients for select
  using (
    rep_id = auth.uid()
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Clients: rep inserts own"
  on public.clients for insert
  with check (rep_id = auth.uid());

create policy "Clients: rep updates own or admin updates all"
  on public.clients for update
  using (
    rep_id = auth.uid()
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Clients: rep deletes own or admin deletes all"
  on public.clients for delete
  using (
    rep_id = auth.uid()
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- Quotes table
create table public.quotes (
  id uuid default gen_random_uuid() primary key,
  client_id uuid references public.clients(id) on delete cascade not null,
  rep_id uuid references public.profiles(id) on delete cascade not null,
  status text not null default 'draft' check (status in ('draft','sent','accepted','rejected')),
  notes text,
  total numeric(12,2) not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.quotes enable row level security;

create policy "Quotes: rep owns or admin sees all"
  on public.quotes for select
  using (
    rep_id = auth.uid()
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Quotes: rep inserts own"
  on public.quotes for insert
  with check (rep_id = auth.uid());

create policy "Quotes: rep updates own or admin updates all"
  on public.quotes for update
  using (
    rep_id = auth.uid()
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Quotes: rep deletes own or admin deletes all"
  on public.quotes for delete
  using (
    rep_id = auth.uid()
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- Quote items table
create table public.quote_items (
  id uuid default gen_random_uuid() primary key,
  quote_id uuid references public.quotes(id) on delete cascade not null,
  product_name text not null,
  quantity integer not null default 1,
  unit_price numeric(12,2) not null default 0,
  created_at timestamptz default now()
);

alter table public.quote_items enable row level security;

create policy "Quote items: via quote access"
  on public.quote_items for select
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id
        and (
          q.rep_id = auth.uid()
          or exists (
            select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
          )
        )
    )
  );

create policy "Quote items: rep inserts via own quote"
  on public.quote_items for insert
  with check (
    exists (
      select 1 from public.quotes q where q.id = quote_id and q.rep_id = auth.uid()
    )
  );

create policy "Quote items: rep updates via own quote or admin"
  on public.quote_items for update
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id
        and (
          q.rep_id = auth.uid()
          or exists (
            select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
          )
        )
    )
  );

create policy "Quote items: rep deletes via own quote or admin"
  on public.quote_items for delete
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_id
        and (
          q.rep_id = auth.uid()
          or exists (
            select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
          )
        )
    )
  );

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Update updated_at automatically
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger clients_updated_at before update on public.clients
  for each row execute procedure public.set_updated_at();

create trigger quotes_updated_at before update on public.quotes
  for each row execute procedure public.set_updated_at();
