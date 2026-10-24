-- CropConnect Pakistan: database plan for when Lovable Cloud is connected.
-- Mirrors the rules in src/lib/rules.ts. Not applied yet.

create type public.app_role as enum ('farmer', 'buyer');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null, district text not null, village text, business text,
  created_at timestamptz default now()
);
-- Phone numbers kept separately so they are never public.
create table public.private_contacts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text not null check (phone ~ '^03[0-9]{9}$')
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null, unique (user_id, role)
);
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references auth.users(id) on delete cascade,
  crop text not null, quantity numeric not null check (quantity > 0),
  unit text not null check (unit in ('maund','kg','ton','bori')),
  quality text not null check (quality in ('A','B','C')),
  price_per_unit numeric not null check (price_per_unit > 0),
  district text not null, village text not null, harvest_date date not null,
  photos text[] default '{}', status text not null default 'active' check (status in ('active','sold')),
  created_at timestamptz default now()
);
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  price_per_unit numeric not null check (price_per_unit > 0),
  quantity numeric not null check (quantity > 0),
  message text check (char_length(message) <= 300),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz default now()
);

grant select on public.profiles, public.listings to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant select, insert, update on public.private_contacts to authenticated;
grant select on public.user_roles to authenticated;
grant insert, update, delete on public.listings to authenticated;
grant select, insert, update on public.offers to authenticated;
grant all on public.profiles, public.private_contacts, public.user_roles, public.listings, public.offers to service_role;

alter table public.profiles enable row level security;
alter table public.private_contacts enable row level security;
alter table public.user_roles enable row level security;
alter table public.listings enable row level security;
alter table public.offers enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create policy "profiles readable" on public.profiles for select using (true);
create policy "own profile write" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());
create policy "own roles read" on public.user_roles for select to authenticated using (user_id = auth.uid());

-- Phone visible to yourself, or to the other side of an accepted offer.
create policy "contact visible" on public.private_contacts for select to authenticated using (
  user_id = auth.uid() or exists (
    select 1 from public.offers o join public.listings l on l.id = o.listing_id
    where o.status = 'accepted' and (
      (o.buyer_id = auth.uid() and l.farmer_id = private_contacts.user_id) or
      (l.farmer_id = auth.uid() and o.buyer_id = private_contacts.user_id))));
create policy "own contact write" on public.private_contacts for insert to authenticated with check (user_id = auth.uid());
create policy "own contact update" on public.private_contacts for update to authenticated using (user_id = auth.uid());

create policy "listings public" on public.listings for select using (true);
create policy "farmer creates" on public.listings for insert to authenticated
  with check (farmer_id = auth.uid() and public.has_role(auth.uid(), 'farmer'));
create policy "owner updates" on public.listings for update to authenticated using (farmer_id = auth.uid());
create policy "owner deletes" on public.listings for delete to authenticated using (farmer_id = auth.uid());

create policy "offer parties read" on public.offers for select to authenticated using (
  buyer_id = auth.uid() or exists (select 1 from public.listings l where l.id = listing_id and l.farmer_id = auth.uid()));
create policy "buyer creates offer" on public.offers for insert to authenticated
  with check (buyer_id = auth.uid() and public.has_role(auth.uid(), 'buyer') and status = 'pending');
create policy "farmer answers offer" on public.offers for update to authenticated using (
  exists (select 1 from public.listings l where l.id = listing_id and l.farmer_id = auth.uid()));
-- Photos: private-per-user storage bucket "crop-photos", path "<user_id>/<file>".
