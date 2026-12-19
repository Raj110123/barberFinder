-- Sample data for development: Mumbai, 5 shops, 10 barbers, 8 fake customers.
-- All IDs are fixed so the data is easy to find and remove (see cleanup at the bottom).
-- Run once, in the Supabase SQL Editor (it runs as admin, so it bypasses RLS).
-- Photos go through the real triggers: location is checked against the shop,
-- then customers "confirm" them. Photo #5 of each set stays unconfirmed (unverified).

begin;

-- ── Shops ────────────────────────────────────────────────────
insert into public.shops (id, name, address, city, location, phone) values
  ('a0000000-0000-4000-8000-000000000001', 'Fade Factory',    'Hill Road, Bandra West',          'Mumbai', 'SRID=4326;POINT(72.8295 19.0596)', '+91 90000 00001'),
  ('a0000000-0000-4000-8000-000000000002', 'Sharp & Co.',     'Lokhandwala, Andheri West',       'Mumbai', 'SRID=4326;POINT(72.8277 19.1363)', '+91 90000 00002'),
  ('a0000000-0000-4000-8000-000000000003', 'The Chair Room',  'Senapati Bapat Marg, Lower Parel','Mumbai', 'SRID=4326;POINT(72.8302 18.9986)', '+91 90000 00003'),
  ('a0000000-0000-4000-8000-000000000004', 'Lakeside Cuts',   'Hiranandani Gardens, Powai',      'Mumbai', 'SRID=4326;POINT(72.9060 19.1176)', '+91 90000 00004'),
  ('a0000000-0000-4000-8000-000000000005', 'Causeway Barbers','Colaba Causeway, Colaba',         'Mumbai', 'SRID=4326;POINT(72.8147 18.9067)', '+91 90000 00005');

-- ── Barbers ──────────────────────────────────────────────────
insert into public.barbers (id, name, bio, instagram_handle) values
  ('b0000000-0000-4000-8000-000000000001', 'Imran Shaikh',  'Tapers and razor line-ups. 9 years behind the chair.', 'imran.cuts'),
  ('b0000000-0000-4000-8000-000000000002', 'Rahul Pawar',   'Textured crops and French crops for straight hair.',    'rahul.crops'),
  ('b0000000-0000-4000-8000-000000000003', 'Vikram Rao',    'Skin fades, high fades, burst fades.',                  'vikram.fades'),
  ('b0000000-0000-4000-8000-000000000004', 'Arjun Mehta',   'Quick, clean buzz cuts and tapers.',                    null),
  ('b0000000-0000-4000-8000-000000000005', 'Sameer Khan',   'Beard sculpting and low tapers.',                       'sameer.beards'),
  ('b0000000-0000-4000-8000-000000000006', 'Dev Patel',     'Classic scissor work: pompadours and quiffs.',          'dev.classic'),
  ('b0000000-0000-4000-8000-000000000007', 'Nikhil Joshi',  'Low-maintenance tapers and fades.',                     null),
  ('b0000000-0000-4000-8000-000000000008', 'Faisal Ansari', 'Tapers for curly and coily hair.',                      'faisal.taper'),
  ('b0000000-0000-4000-8000-000000000009', 'Karan Singh',   'Modern mullets and textured cuts.',                     'karan.mullet'),
  ('b0000000-0000-4000-8000-000000000010', 'Aditya Nair',   'Moved from Bandra to Colaba in 2025. Tapers and crew cuts.', 'aditya.nair');

-- ── Shop history (trigger sets barbers.current_shop_id) ─────
insert into public.barber_shop_history (barber_id, shop_id, started_at, ended_at) values
  ('b0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000001', '2022-01-10', '2025-06-30'), -- past
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', '2021-03-01', null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', '2023-08-15', null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000002', '2020-05-01', null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', '2024-02-01', null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000003', '2019-11-01', null),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000003', '2022-07-01', null),
  ('b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000004', '2023-01-01', null),
  ('b0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000004', '2021-09-01', null),
  ('b0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000005', '2024-04-01', null),
  ('b0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000005', '2025-07-01', null);  -- current

-- ── Fake customers (no password: nobody can sign in as them) ─
-- The on_auth_user_created trigger creates their profiles.
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data, created_at, updated_at)
select
  ('c0000000-0000-4000-8000-00000000000' || n)::uuid,
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'seed.customer' || n || '@example.com',
  jsonb_build_object('full_name', (array['Aman','Rohan','Kabir','Yusuf','Siddharth','Neel','Zaid','Varun'])[n]),
  '{}'::jsonb,
  now(),
  now()
from generate_series(1, 8) n;

-- ── What each barber has done: style, number of photos, typical rating ─
create temp table seed_spec (barber_no int, style_slug text, n int, base numeric) on commit drop;
insert into seed_spec values
  (1,  'low-taper',     6, 4.8), (1,  'mid-fade',   4, 4.5), (1, 'line-up',    3, 4.7),
  (2,  'textured-crop', 5, 4.6), (2,  'french-crop',4, 4.4),
  (3,  'skin-fade',     6, 4.9), (3,  'high-fade',  4, 4.6), (3, 'burst-fade', 3, 4.2),
  (4,  'low-taper',     4, 4.1), (4,  'buzz-cut',   5, 4.5),
  (5,  'low-taper',     5, 4.6), (5,  'beard-trim', 6, 4.8),
  (6,  'pompadour',     4, 4.7), (6,  'quiff',      4, 4.5), (6, 'undercut',   3, 4.3),
  (7,  'mid-taper',     5, 4.4), (7,  'low-fade',   4, 4.2),
  (8,  'low-taper',     6, 4.3), (8,  'skin-fade',  3, 3.8),
  (9,  'mullet',        4, 4.6), (9,  'textured-crop', 4, 4.3),
  (10, 'crew-cut',      4, 4.5), (10, 'low-taper',  3, 4.9), (10, 'high-taper', 4, 4.4);

-- ── Photos: taken at the barber's current shop (so location_verified = true) ─
-- image_path encodes style, barber number and photo number: seed/<style>/<barber>_<n>.jpg
insert into public.photos (barber_id, customer_id, image_path, hair_type, taken_at, taken_location)
select
  b.id,
  ('c0000000-0000-4000-8000-00000000000' || (1 + (g + sp.barber_no) % 8))::uuid,
  format('seed/%s/%s_%s.jpg', sp.style_slug, sp.barber_no, g),
  (array['straight','wavy','curly','coily','thin','receding'])[1 + (g + sp.barber_no) % 6]::public.hair_type,
  now() - make_interval(days => g * 11 + sp.barber_no * 3),
  sh.location
from seed_spec sp
cross join lateral generate_series(1, sp.n) g
join public.barbers b on b.id = ('b0000000-0000-4000-8000-0000000000' || lpad(sp.barber_no::text, 2, '0'))::uuid
join public.shops sh on sh.id = b.current_shop_id;

-- Tag each photo with its style.
insert into public.photo_styles (photo_id, style_id)
select p.id, s.id
from public.photos p
join public.styles s on s.slug = split_part(p.image_path, '/', 2)
where p.image_path like 'seed/%';

-- Customers confirm their cuts, except photo #5 of each set (stays unverified).
update public.photos
set customer_confirmed_at = taken_at + interval '2 hours'
where image_path like 'seed/%'
  and (regexp_match(image_path, '_(\d+)\.jpg$'))[1]::int <> 5;

-- ── Reviews on verified photos, scattered around each barber's typical rating ─
insert into public.reviews (photo_id, customer_id, rating, comment, created_at)
select
  p.id,
  p.customer_id,
  least(5, greatest(1, round(sp.base + (array[0.2, -0.3, 0.4, -0.1, 0, -0.4])[1 + x.photo_no % 6])))::smallint,
  (array[
    'Exactly what I asked for.',
    'Clean blend, will come back.',
    'Really understood my hair type.',
    'Took their time, sharp lines.',
    'Good cut, slightly long wait.',
    null
  ])[1 + x.photo_no % 6],
  p.customer_confirmed_at + interval '1 day'
from public.photos p
cross join lateral (
  select
    (regexp_match(p.image_path, '_(\d+)\.jpg$'))[1]::int        as photo_no,
    split_part(split_part(p.image_path, '/', 3), '_', 1)::int   as barber_no
) x
join seed_spec sp on sp.barber_no = x.barber_no and sp.style_slug = split_part(p.image_path, '/', 2)
where p.image_path like 'seed/%'
  and p.verified;

-- ── Claim codes for the sample barbers (needs the barber_claims migration) ─
insert into public.barber_claim_codes (code, barber_id) values
  ('IMRAN-4821',  'b0000000-0000-4000-8000-000000000001'),
  ('RAHUL-7359',  'b0000000-0000-4000-8000-000000000002'),
  ('VIKRAM-2164', 'b0000000-0000-4000-8000-000000000003'),
  ('ARJUN-9037',  'b0000000-0000-4000-8000-000000000004'),
  ('SAMEER-5512', 'b0000000-0000-4000-8000-000000000005'),
  ('DEV-6648',    'b0000000-0000-4000-8000-000000000006'),
  ('NIKHIL-3095', 'b0000000-0000-4000-8000-000000000007'),
  ('FAISAL-8270', 'b0000000-0000-4000-8000-000000000008'),
  ('KARAN-1743',  'b0000000-0000-4000-8000-000000000009'),
  ('ADITYA-4406', 'b0000000-0000-4000-8000-000000000010');

commit;

-- ── Cleanup: run these to remove all sample data ────────────
-- delete from public.barbers where id::text like 'b0000000-%';   -- cascades to photos, tags, reviews, history
-- delete from public.shops   where id::text like 'a0000000-%';
-- delete from auth.users     where email like 'seed.customer%@example.com'; -- cascades to profiles
