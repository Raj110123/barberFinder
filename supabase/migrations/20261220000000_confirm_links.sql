-- Customer confirmation by link (no login needed).
--
-- 1. The barber types the customer's phone number; we create a secret, single-use link
--    that expires in 24 hours. The barber sends it on WhatsApp.
-- 2. The customer opens the link on their own phone, says "yes, that's my cut",
--    picks their hair type and rates the cut.
-- 3. If the customer's phone is near where the photo was taken, within an hour,
--    they were together: the photo becomes verified (works for shops and home visits).
--    Otherwise it is only "customer confirmed" and does not count in rankings.
--
-- Privacy: the phone number is never stored, only a one-way hash (to spot abuse)
-- and its last two digits (so the barber can see who a link went to).
-- The customer's location is never stored, only whether they were together.

create extension if not exists pgcrypto with schema extensions;

-- ── Links ──────────────────────────────────────────────────────
create table public.photo_confirm_links (
  token          text primary key,
  photo_id       uuid not null references public.photos (id) on delete cascade,
  phone_hash     text not null,
  phone_last2    text not null,
  created_at     timestamptz not null default now(),
  expires_at     timestamptz not null,
  used_at        timestamptz,
  was_together   boolean
);
create index photo_confirm_links_photo_idx on public.photo_confirm_links (photo_id);
create index photo_confirm_links_phone_idx on public.photo_confirm_links (phone_hash, used_at);

-- Private: no policies, no grants. Only the functions below touch it.
alter table public.photo_confirm_links enable row level security;
revoke all on public.photo_confirm_links from anon, authenticated;

-- ── Reviews can come from a link (no logged-in customer) ───────
alter table public.reviews alter column customer_id drop not null;
-- One link-based review per photo.
create unique index reviews_one_anonymous_per_photo
  on public.reviews (photo_id) where customer_id is null;

-- ── 1. Barber creates a link ───────────────────────────────────
-- p_phone: digits only, with country code (e.g. 919876543210). Returns the secret token.
create function public.create_confirm_link(p_photo_id uuid, p_phone text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  if p_phone !~ '^[0-9]{10,15}$' then
    raise exception 'Enter a valid phone number';
  end if;

  if not exists (
    select 1
    from public.photos p
    join public.barbers b on b.id = p.barber_id
    where p.id = p_photo_id
      and b.profile_id = (select auth.uid())
  ) then
    raise exception 'Photo not found or not yours';
  end if;

  if exists (select 1 from public.photos where id = p_photo_id and customer_confirmed_at is not null) then
    raise exception 'This photo is already confirmed';
  end if;

  -- Only the newest link for a photo works.
  update public.photo_confirm_links
  set expires_at = now()
  where photo_id = p_photo_id and used_at is null and expires_at > now();

  v_token := encode(extensions.gen_random_bytes(24), 'hex');

  insert into public.photo_confirm_links (token, photo_id, phone_hash, phone_last2, expires_at)
  values (
    v_token,
    p_photo_id,
    encode(extensions.digest(p_phone, 'sha256'), 'hex'),
    right(p_phone, 2),
    now() + interval '24 hours'
  );

  return v_token;
end;
$$;

-- ── 2. Confirm page reads what the link is about ───────────────
create function public.get_confirm_link(p_token text)
returns table (
  status       text,      -- 'open' | 'used' | 'expired'
  barber_name  text,
  shop_name    text,
  image_path   text,      -- only while open
  taken_at     timestamptz,
  style_names  text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    case
      when l.used_at is not null then 'used'
      when l.expires_at <= now() then 'expired'
      else 'open'
    end,
    b.name,
    s.name,
    case when l.used_at is null and l.expires_at > now() then p.image_path end,
    p.taken_at,
    (select string_agg(st.name, ', ' order by st.name)
       from public.photo_styles ps join public.styles st on st.id = ps.style_id
      where ps.photo_id = p.id)
  from public.photo_confirm_links l
  join public.photos p on p.id = l.photo_id
  join public.barbers b on b.id = p.barber_id
  left join public.shops s on s.id = p.shop_id
  where l.token = p_token;
$$;

-- ── 3. Customer confirms and rates ─────────────────────────────
-- p_lat / p_lng: the customer's phone location right now (null if they said no).
-- Returns 'verified' or 'confirmed'.
create function public.confirm_by_link(
  p_token     text,
  p_hair_type public.hair_type,
  p_rating    smallint,
  p_comment   text,
  p_lat       double precision,
  p_lng       double precision
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_link     public.photo_confirm_links;
  v_photo    public.photos;
  v_together boolean;
  v_verified boolean;
begin
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'Choose a rating from 1 to 5 stars';
  end if;

  select * into v_link
  from public.photo_confirm_links
  where token = p_token
  for update;

  if not found then
    raise exception 'This link is not valid';
  elsif v_link.used_at is not null then
    raise exception 'This cut has already been confirmed';
  elsif v_link.expires_at <= now() then
    raise exception 'This link has expired. Ask your barber to send a new one';
  end if;

  select * into v_photo from public.photos where id = v_link.photo_id for update;

  -- A logged-in barber can't confirm their own photo.
  if exists (
    select 1 from public.barbers b
    where b.id = v_photo.barber_id and b.profile_id = (select auth.uid())
  ) then
    raise exception 'You can''t confirm your own photo. Send the link to your customer';
  end if;

  -- Abuse guard: one phone number can confirm at most 3 cuts per barber per day.
  if (
    select count(*)
    from public.photo_confirm_links l
    join public.photos p on p.id = l.photo_id
    where l.phone_hash = v_link.phone_hash
      and l.used_at > now() - interval '24 hours'
      and p.barber_id = v_photo.barber_id
  ) >= 3 then
    raise exception 'Too many confirmations from this number today';
  end if;

  -- Together = customer's phone within 300 m of the photo, within 1 hour of it being taken.
  v_together := coalesce(
    p_lat is not null and p_lng is not null
      and v_photo.taken_location is not null
      and now() - v_photo.taken_at <= interval '1 hour'
      and extensions.st_dwithin(
            v_photo.taken_location,
            extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
            300),
    false
  );

  update public.photos
  set customer_confirmed_at = now(),
      customer_id           = coalesce((select auth.uid()), customer_id),
      hair_type             = coalesce(p_hair_type, hair_type),
      location_verified     = location_verified or v_together
  where id = v_photo.id
  returning verified into v_verified;

  insert into public.reviews (photo_id, customer_id, rating, comment)
  values (v_photo.id, (select auth.uid()), p_rating, nullif(left(trim(p_comment), 500), ''));

  update public.photo_confirm_links
  set used_at = now(), was_together = v_together
  where token = p_token;

  return case when v_verified then 'verified' else 'confirmed' end;
end;
$$;

-- ── Photo file is viewable while its link is open ──────────────
create function public.photo_has_open_link(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.photo_confirm_links l
    join public.photos p on p.id = l.photo_id
    where p.image_path = p_path
      and l.used_at is null
      and l.expires_at > now()
  );
$$;

create policy "Photo files with an open confirm link" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'photos' and public.photo_has_open_link(objects.name));

-- ── Who may call what ──────────────────────────────────────────
revoke all on function public.create_confirm_link(uuid, text) from public, anon;
revoke all on function public.get_confirm_link(text) from public;
revoke all on function public.confirm_by_link(text, public.hair_type, smallint, text, double precision, double precision) from public;
revoke all on function public.photo_has_open_link(text) from public;

grant execute on function public.create_confirm_link(uuid, text) to authenticated;
grant execute on function public.get_confirm_link(text) to anon, authenticated;
grant execute on function public.confirm_by_link(text, public.hair_type, smallint, text, double precision, double precision) to anon, authenticated;
grant execute on function public.photo_has_open_link(text) to anon, authenticated;
