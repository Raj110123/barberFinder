-- Barber accounts: claim an existing profile with a one-time code, or create a new one.
-- Codes are handed to barbers in person; the table is not reachable through the API.

create table public.barber_claim_codes (
  code       text primary key,                -- stored upper-case, e.g. 'IMRAN-4821'
  barber_id  uuid not null unique references public.barbers (id) on delete cascade,
  created_at timestamptz not null default now(),
  used_at    timestamptz,
  used_by    uuid references public.profiles (id) on delete set null
);
alter table public.barber_claim_codes enable row level security;
-- No policies and no grants: only admins (SQL Editor) and the function below can read it.

-- Link the logged-in user to an existing barber profile using a claim code.
create function public.claim_barber_profile(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := (select auth.uid());
  v_code      text := upper(trim(p_code));
  v_barber_id uuid;
begin
  if v_uid is null then
    raise exception 'You need to be logged in';
  end if;
  if exists (select 1 from public.barbers where profile_id = v_uid) then
    raise exception 'You already have a barber profile';
  end if;

  select c.barber_id into v_barber_id
  from public.barber_claim_codes c
  where c.code = v_code and c.used_at is null
  for update;
  if v_barber_id is null then
    raise exception 'That code is invalid or has already been used';
  end if;

  update public.barbers set profile_id = v_uid
  where id = v_barber_id and profile_id is null;
  if not found then
    raise exception 'That profile has already been claimed';
  end if;

  update public.barber_claim_codes set used_at = now(), used_by = v_uid where code = v_code;
  update public.profiles set role = 'barber' where id = v_uid;
  return v_barber_id;
end;
$$;

-- Create a brand-new barber profile for the logged-in user (no shop yet: an admin adds that).
create function public.create_barber_profile(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := (select auth.uid());
  v_barber_id uuid;
begin
  if v_uid is null then
    raise exception 'You need to be logged in';
  end if;
  if coalesce(trim(p_name), '') = '' then
    raise exception 'Please enter your name';
  end if;
  if exists (select 1 from public.barbers where profile_id = v_uid) then
    raise exception 'You already have a barber profile';
  end if;

  insert into public.barbers (profile_id, name) values (v_uid, trim(p_name))
  returning id into v_barber_id;
  update public.profiles set role = 'barber' where id = v_uid;
  return v_barber_id;
end;
$$;

revoke execute on function public.claim_barber_profile(text)  from public, anon;
revoke execute on function public.create_barber_profile(text) from public, anon;
grant  execute on function public.claim_barber_profile(text)  to authenticated;
grant  execute on function public.create_barber_profile(text) to authenticated;
