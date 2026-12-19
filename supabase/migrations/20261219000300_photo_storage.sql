-- Photo storage: a private bucket whose files are readable exactly when the
-- matching public.photos row is readable (verified = everyone; unverified =
-- only the barber and the customer). The web app serves files via signed URLs.
--
-- File layout: photos/<barber_id>/<photo_id>.<ext>
-- Upload flow (barber app): insert the photos row first (image_path set), then upload the file.

-- ── Bucket ───────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']);

-- Storage policies look photos up by path.
create index photos_image_path_idx on public.photos (image_path);

-- ── Storage access rules ─────────────────────────────────────

-- Read a file only if you can read its photos row (photos RLS applies inside).
create policy "Photo files follow photo visibility" on storage.objects
  for select using (
    bucket_id = 'photos'
    and exists (select 1 from public.photos p where p.image_path = objects.name)
  );

-- Barbers upload only into their own folder.
create policy "Barbers upload to own folder" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'photos'
    and exists (
      select 1 from public.barbers b
      where b.id::text = (storage.foldername(objects.name))[1]
        and b.profile_id = (select auth.uid())
    )
  );

-- Barbers delete only from their own folder. No update policy: files are never replaced.
create policy "Barbers delete from own folder" on storage.objects
  for delete to authenticated using (
    bucket_id = 'photos'
    and exists (
      select 1 from public.barbers b
      where b.id::text = (storage.foldername(objects.name))[1]
        and b.profile_id = (select auth.uid())
    )
  );

-- ── Photo rows must point into the barber's own folder ──────
-- Otherwise barber A could create a row pointing at barber B's unverified file
-- and read it through the policy above. ('seed/' paths are sample data with no files.)
create or replace function public.prepare_photo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shop_id  uuid;
  v_shop_loc extensions.geography;
begin
  if new.image_path not like new.barber_id::text || '/%'
     and new.image_path not like 'seed/%' then
    raise exception 'image_path must be inside the barber''s folder (%/...)', new.barber_id;
  end if;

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
