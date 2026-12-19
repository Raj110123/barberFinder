-- Initial schema for the barber discovery app.
-- Barbers are the main entity; shops are just where they currently work.

-- ─────────────────────────────────────────────────────────────
-- Extensions
-- ─────────────────────────────────────────────────────────────
create extension if not exists postgis with schema extensions;

-- ─────────────────────────────────────────────────────────────
-- Types
-- ─────────────────────────────────────────────────────────────
create type public.user_role as enum ('customer', 'barber');
create type public.hair_type as enum ('straight', 'wavy', 'curly', 'coily', 'thin', 'receding');

-- ─────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────

-- One row per logged-in user (created automatically on sign-up, see trigger below).
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  avatar_url   text,
  role         public.user_role not null default 'customer',
  created_at   timestamptz not null default now()
);

create table public.shops (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  address         text not null,
  city            text not null,
  location        extensions.geography(Point, 4326) not null,
  phone           text,
  google_place_id text unique,
  created_at      timestamptz not null default now()
);
create index shops_location_idx on public.shops using gist (location);
create index shops_city_idx on public.shops (city);

-- profile_id is nullable so barbers can be listed before they sign up and claim the profile.
create table public.barbers (
  id               uuid primary key default gen_random_uuid(),
  profile_id       uuid unique references public.profiles (id) on delete set null,
  name             text not null,
  bio              text,
  instagram_handle text,
  current_shop_id  uuid references public.shops (id) on delete set null, -- kept in sync from barber_shop_history
  created_at       timestamptz not null default now()
);
create index barbers_current_shop_idx on public.barbers (current_shop_id);

-- Where a barber has worked. ended_at null = current shop. Portfolio follows the barber.
create table public.barber_shop_history (
  id         uuid primary key default gen_random_uuid(),
  barber_id  uuid not null references public.barbers (id) on delete cascade,
  shop_id    uuid not null references public.shops (id) on delete cascade,
  started_at date not null default current_date,
  ended_at   date,
  check (ended_at is null or ended_at >= started_at)
);
-- At most one current shop per barber.
create unique index barber_shop_history_one_current_idx
  on public.barber_shop_history (barber_id) where ended_at is null;

create table public.styles (
  id   uuid primary key default gen_random_uuid(),
  slug text not null unique, -- e.g. 'low-taper'
  name text not null         -- e.g. 'Low taper'
);

create table public.photos (
  id                    uuid primary key default gen_random_uuid(),
  barber_id             uuid not null references public.barbers (id) on delete cascade,
  customer_id           uuid references public.profiles (id) on delete set null,
  shop_id               uuid references public.shops (id) on delete set null, -- set by trigger
  image_path            text not null, -- path in Supabase Storage
  hair_type             public.hair_type,
  taken_at              timestamptz not null default now(),
  taken_location        extensions.geography(Point, 4326),
  location_verified     boolean not null default false, -- set by trigger, never by the client
  customer_confirmed_at timestamptz,                     -- set only via confirm_photo()
  verified              boolean generated always as
                          (location_verified and customer_confirmed_at is not null) stored,
  created_at            timestamptz not null default now()
);
create index photos_barber_idx on public.photos (barber_id);
create index photos_verified_idx on public.photos (barber_id) where verified;

create table public.photo_styles (
  photo_id uuid not null references public.photos (id) on delete cascade,
  style_id uuid not null references public.styles (id) on delete cascade,
  primary key (photo_id, style_id)
);
create index photo_styles_style_idx on public.photo_styles (style_id);

-- A review belongs to a photo, so it rates the styles in that photo.
create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  photo_id    uuid not null references public.photos (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now(),
  unique (photo_id, customer_id)
);

-- ─────────────────────────────────────────────────────────────
-- Triggers
-- ─────────────────────────────────────────────────────────────

-- Create a profile when someone signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep barbers.current_shop_id in sync with the open row in barber_shop_history.
create function public.sync_current_shop()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_barber_id uuid;
begin
  if tg_op = 'DELETE' then
    v_barber_id := old.barber_id;
  else
    v_barber_id := new.barber_id;
  end if;

  update public.barbers b
  set current_shop_id = (
    select h.shop_id
    from public.barber_shop_history h
    where h.barber_id = v_barber_id and h.ended_at is null
    limit 1
  )
  where b.id = v_barber_id;

  return null;
end;
$$;

create trigger barber_shop_history_sync
  after insert or update or delete on public.barber_shop_history
  for each row execute function public.sync_current_shop();

-- On photo upload: the database (not the app) decides the shop and whether
-- the photo was taken there (within 150 m). Customer confirmation starts empty.
create function public.prepare_photo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shop_id  uuid;
  v_shop_loc extensions.geography;
begin
  select b.current_shop_id into v_shop_id
  from public.barbers b
  where b.id = new.barber_id;

  select s.location into v_shop_loc
  from public.shops s
  where s.id = v_shop_id;

  new.shop_id := v_shop_id;
  new.location_verified := coalesce(
    new.taken_location is not null
      and v_shop_loc is not null
      and extensions.st_dwithin(new.taken_location, v_shop_loc, 150),
    false
  );
  new.customer_confirmed_at := null;
  return new;
end;
$$;

create trigger photos_prepare
  before insert on public.photos
  for each row execute function public.prepare_photo();

-- ─────────────────────────────────────────────────────────────
-- Functions called by the app
-- ─────────────────────────────────────────────────────────────

-- The customer in the photo confirms "yes, that's my cut".
create function public.confirm_photo(p_photo_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.photos
  set customer_confirmed_at = now()
  where id = p_photo_id
    and customer_id = (select auth.uid())
    and customer_confirmed_at is null;

  if not found then
    raise exception 'Photo not found, not yours, or already confirmed';
  end if;
end;
$$;

-- Main search: barbers near a point with verified photos of a style,
-- best rated first, then most verified photos, then nearest.
create function public.search_barbers(
  p_style_slug text,
  p_lat        double precision,
  p_lng        double precision,
  p_radius_m   integer default 10000,
  p_hair_type  public.hair_type default null
)
returns table (
  barber_id            uuid,
  barber_name          text,
  shop_id              uuid,
  shop_name            text,
  shop_address         text,
  distance_m           double precision,
  verified_photo_count bigint,
  review_count         bigint,
  avg_rating           numeric
)
language sql
stable
set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g
  ),
  stats as (
    select
      p.barber_id,
      count(distinct p.id)   as verified_photo_count,
      count(r.id)            as review_count,
      round(avg(r.rating), 2) as avg_rating
    from public.photos p
    join public.photo_styles ps on ps.photo_id = p.id
    join public.styles s on s.id = ps.style_id and s.slug = p_style_slug
    left join public.reviews r on r.photo_id = p.id
    where p.verified
      and (p_hair_type is null or p.hair_type = p_hair_type)
    group by p.barber_id
  )
  select
    b.id,
    b.name,
    sh.id,
    sh.name,
    sh.address,
    extensions.st_distance(sh.location, o.g),
    x.verified_photo_count,
    x.review_count,
    x.avg_rating
  from stats x
  join public.barbers b on b.id = x.barber_id
  join public.shops sh on sh.id = b.current_shop_id
  cross join origin o
  where extensions.st_dwithin(sh.location, o.g, p_radius_m)
  order by x.avg_rating desc nulls last, x.verified_photo_count desc, 6 asc
  limit 50;
$$;

-- Per-style stats for a barber's profile page. Only verified photos count.
create view public.barber_style_stats
with (security_invoker = true) as
select
  p.barber_id,
  ps.style_id,
  count(distinct p.id)    as verified_photo_count,
  count(r.id)             as review_count,
  round(avg(r.rating), 2) as avg_rating
from public.photos p
join public.photo_styles ps on ps.photo_id = p.id
left join public.reviews r on r.photo_id = p.id
where p.verified
group by p.barber_id, ps.style_id;

-- ─────────────────────────────────────────────────────────────
-- Row-level security
-- Writes to shops, styles and shop history go through admin tools for now.
-- ─────────────────────────────────────────────────────────────
alter table public.profiles            enable row level security;
alter table public.shops               enable row level security;
alter table public.barbers             enable row level security;
alter table public.barber_shop_history enable row level security;
alter table public.styles              enable row level security;
alter table public.photos              enable row level security;
alter table public.photo_styles        enable row level security;
alter table public.reviews             enable row level security;

-- Public read access for discovery data.
create policy "Profiles are public"     on public.profiles            for select using (true);
create policy "Shops are public"        on public.shops               for select using (true);
create policy "Barbers are public"      on public.barbers             for select using (true);
create policy "Shop history is public"  on public.barber_shop_history for select using (true);
create policy "Styles are public"       on public.styles              for select using (true);
create policy "Reviews are public"      on public.reviews             for select using (true);

-- Profiles: users edit only their own name and avatar.
create policy "Users update own profile" on public.profiles
  for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke update on public.profiles from anon, authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- Barbers: edit only their own bio fields (not current shop).
create policy "Barbers update own profile" on public.barbers
  for update using ((select auth.uid()) = profile_id) with check ((select auth.uid()) = profile_id);
revoke update on public.barbers from anon, authenticated;
grant update (name, bio, instagram_handle) on public.barbers to authenticated;

-- Photos: verified ones are public; the barber and the customer also see unverified ones.
create policy "Photos visible when verified or involved" on public.photos
  for select using (
    verified
    or customer_id = (select auth.uid())
    or exists (
      select 1 from public.barbers b
      where b.id = barber_id and b.profile_id = (select auth.uid())
    )
  );

create policy "Barbers upload own photos" on public.photos
  for insert with check (
    exists (
      select 1 from public.barbers b
      where b.id = barber_id and b.profile_id = (select auth.uid())
    )
  );

create policy "Barbers delete own photos" on public.photos
  for delete using (
    exists (
      select 1 from public.barbers b
      where b.id = barber_id and b.profile_id = (select auth.uid())
    )
  );
-- No update policy: verification fields change only via triggers and confirm_photo().

-- Photo styles: visible when the photo is visible; the photo's barber manages tags.
create policy "Photo styles follow photo visibility" on public.photo_styles
  for select using (exists (select 1 from public.photos p where p.id = photo_id));

create policy "Barbers tag own photos" on public.photo_styles
  for insert with check (
    exists (
      select 1 from public.photos p
      join public.barbers b on b.id = p.barber_id
      where p.id = photo_id and b.profile_id = (select auth.uid())
    )
  );

create policy "Barbers untag own photos" on public.photo_styles
  for delete using (
    exists (
      select 1 from public.photos p
      join public.barbers b on b.id = p.barber_id
      where p.id = photo_id and b.profile_id = (select auth.uid())
    )
  );

-- Reviews: only the customer in a verified photo can review it.
create policy "Customers review own verified cuts" on public.reviews
  for insert with check (
    customer_id = (select auth.uid())
    and exists (
      select 1 from public.photos p
      where p.id = photo_id and p.customer_id = (select auth.uid()) and p.verified
    )
  );

create policy "Customers edit own reviews" on public.reviews
  for update using (customer_id = (select auth.uid())) with check (customer_id = (select auth.uid()));

create policy "Customers delete own reviews" on public.reviews
  for delete using (customer_id = (select auth.uid()));

-- ─────────────────────────────────────────────────────────────
-- Reference data
-- ─────────────────────────────────────────────────────────────
insert into public.styles (slug, name) values
  ('low-taper',     'Low taper'),
  ('mid-taper',     'Mid taper'),
  ('high-taper',    'High taper'),
  ('low-fade',      'Low fade'),
  ('mid-fade',      'Mid fade'),
  ('high-fade',     'High fade'),
  ('skin-fade',     'Skin fade'),
  ('burst-fade',    'Burst fade'),
  ('buzz-cut',      'Buzz cut'),
  ('crew-cut',      'Crew cut'),
  ('textured-crop', 'Textured crop'),
  ('french-crop',   'French crop'),
  ('quiff',         'Quiff'),
  ('pompadour',     'Pompadour'),
  ('undercut',      'Undercut'),
  ('mullet',        'Mullet'),
  ('line-up',       'Line up'),
  ('beard-trim',    'Beard trim');
