-- Grant the Data API roles access to the tables.
-- New Supabase projects don't grant this automatically. Row-level security
-- (from the initial migration) still decides which rows each user can touch.

grant usage on schema public to anon, authenticated;

-- Everyone (logged in or not) can read discovery data.
grant select on
  public.profiles,
  public.shops,
  public.barbers,
  public.barber_shop_history,
  public.styles,
  public.photos,
  public.photo_styles,
  public.reviews,
  public.barber_style_stats
to anon, authenticated;

-- Logged-in users can write where the RLS policies allow it.
grant insert, delete on public.photos       to authenticated;
grant insert, delete on public.photo_styles to authenticated;
grant insert, update, delete on public.reviews to authenticated;
-- Column-level update grants for profiles and barbers are in the initial migration.

-- Functions the app calls.
grant execute on function public.search_barbers(text, double precision, double precision, integer, public.hair_type)
  to anon, authenticated;
grant execute on function public.confirm_photo(uuid) to authenticated;
revoke execute on function public.confirm_photo(uuid) from anon, public;
