-- Rank search results by a weighted (Bayesian) rating instead of the raw average,
-- so a barber with 1 review at 5★ doesn't outrank one with 50 reviews at 4.9★.
--
--   score = (C × m + sum of ratings) / (C + review count)
--   m = average rating across all verified reviews (4.0 if there are none yet)
--   C = 5: every barber starts as if they had 5 reviews at the site average.
--
-- The return type changes (new `score` column), so the function is dropped and recreated.

drop function public.search_barbers(text, double precision, double precision, integer, public.hair_type);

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
  avg_rating           numeric,
  score                numeric
)
language sql
stable
set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g
  ),
  baseline as (
    select coalesce(avg(r.rating), 4.0)::numeric as m, 5::numeric as c
    from public.reviews r
    join public.photos p on p.id = r.photo_id
    where p.verified
  ),
  stats as (
    select
      p.barber_id,
      count(distinct p.id)          as verified_photo_count,
      count(r.id)                   as review_count,
      round(avg(r.rating), 2)       as avg_rating,
      coalesce(sum(r.rating), 0)    as rating_sum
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
    x.avg_rating,
    round((pr.c * pr.m + x.rating_sum) / (pr.c + x.review_count), 3)
  from stats x
  join public.barbers b on b.id = x.barber_id
  join public.shops sh on sh.id = b.current_shop_id
  cross join origin o
  cross join baseline pr
  where extensions.st_dwithin(sh.location, o.g, p_radius_m)
  order by 10 desc, x.verified_photo_count desc, 6 asc
  limit 50;
$$;

grant execute on function public.search_barbers(text, double precision, double precision, integer, public.hair_type)
  to anon, authenticated;
