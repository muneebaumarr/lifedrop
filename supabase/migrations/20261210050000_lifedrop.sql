begin;

create schema lifedrop_private;
revoke all on schema lifedrop_private from public, anon, authenticated;
grant usage on schema lifedrop_private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 100),
  role text not null check (role in ('donor', 'requester')),
  blood_group text check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  city text not null default '' check (char_length(city) <= 80),
  is_available boolean not null default false,
  contact_info text check (char_length(contact_info) <= 160),
  share_contact boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint requester_profile_fields check (
    role = 'donor' or (blood_group is null and not is_available and contact_info is null and not share_contact)
  )
);

create table public.blood_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units_required integer not null check (units_required > 0),
  hospital_name text not null check (char_length(btrim(hospital_name)) between 1 and 120),
  city text not null check (char_length(btrim(city)) between 1 and 80),
  urgency text not null default 'standard' check (urgency in ('standard', 'urgent', 'critical')),
  required_by timestamptz not null check (isfinite(required_by)),
  description text check (char_length(description) <= 300),
  status text not null default 'open' check (status in ('open', 'fulfilled', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.blood_requests.description is
  'Visible to eligible app users. Do not store patient identifiers, diagnoses, or contact information.';

create table public.donor_responses (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.blood_requests(id) on delete cascade,
  donor_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'volunteered' check (status in ('volunteered', 'withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, donor_id)
);

create index blood_requests_owner_history_idx on public.blood_requests (requester_id, created_at desc);
create index blood_requests_open_recent_idx on public.blood_requests (created_at desc) where status = 'open';
create index blood_requests_open_discovery_idx on public.blood_requests (blood_group, city) where status = 'open';
create index donor_responses_donor_history_idx on public.donor_responses (donor_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.blood_requests enable row level security;
alter table public.donor_responses enable row level security;

-- Override project defaults. Column grants prevent edits to identity, ownership and timestamps.
revoke all on public.profiles, public.blood_requests, public.donor_responses from public, anon, authenticated;
grant select on public.profiles, public.blood_requests, public.donor_responses to authenticated;
grant update (full_name, blood_group, city, is_available, contact_info, share_contact)
  on public.profiles to authenticated;
grant insert (requester_id, blood_group, units_required, hospital_name, city, urgency, required_by, description),
  update (blood_group, units_required, hospital_name, city, urgency, required_by, description, status)
  on public.blood_requests to authenticated;
grant insert (request_id, donor_id, status), update (status)
  on public.donor_responses to authenticated;

create function lifedrop_private.create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Signup may choose one ordinary app role. Subsequent authorization reads the profile row.
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'full_name'), 100), ''), 'LifeDrop member'),
    case when new.raw_user_meta_data ->> 'role' = 'requester' then 'requester' else 'donor' end
  );
  return new;
end;
$$;
revoke all on function lifedrop_private.create_profile() from public, anon, authenticated;

create trigger lifedrop_create_profile
after insert on auth.users
for each row execute function lifedrop_private.create_profile();

create function lifedrop_private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := statement_timestamp();
  return new;
end;
$$;
revoke all on function lifedrop_private.touch_updated_at() from public, anon, authenticated;

create trigger touch_profile before update on public.profiles
for each row execute function lifedrop_private.touch_updated_at();
create trigger touch_request before update on public.blood_requests
for each row execute function lifedrop_private.touch_updated_at();
create trigger touch_response before update on public.donor_responses
for each row execute function lifedrop_private.touch_updated_at();

create function lifedrop_private.guard_request()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if old.status <> 'open' then
      raise exception 'Closed requests cannot be edited or reopened' using errcode = '23514';
    end if;
    if new.required_by = old.required_by then
      return new;
    end if;
  end if;
  if new.required_by <= statement_timestamp() then
    raise exception 'Choose a future deadline' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function lifedrop_private.guard_request() from public, anon, authenticated;

create trigger guard_request before insert or update on public.blood_requests
for each row execute function lifedrop_private.guard_request();

create function lifedrop_private.guard_volunteering()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_status text;
begin
  if new.status = 'volunteered' then
    -- The row lock serializes volunteering against a concurrent close.
    select status into request_status
      from public.blood_requests where id = new.request_id for share;
    if request_status is distinct from 'open' then
      raise exception 'Volunteering requires an open request' using errcode = '23514';
    end if;
    if tg_op = 'UPDATE' and old.status = 'withdrawn' then
      new.created_at := statement_timestamp();
    end if;
  end if;
  return new;
end;
$$;
revoke all on function lifedrop_private.guard_volunteering() from public, anon, authenticated;

create trigger guard_volunteering before insert or update of status on public.donor_responses
for each row execute function lifedrop_private.guard_volunteering();

-- This helper breaks the RLS dependency between requests and responses. Its answer is
-- limited to the calling user's own participation, including withdrawn response history.
create function lifedrop_private.has_response(target_request_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.donor_responses
    where request_id = target_request_id and donor_id = (select auth.uid())
  );
$$;
revoke all on function lifedrop_private.has_response(uuid) from public, anon, authenticated;
grant execute on function lifedrop_private.has_response(uuid) to authenticated;

create policy profiles_read_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy requests_read_open_or_related on public.blood_requests
  for select to authenticated using (
    status = 'open' or requester_id = (select auth.uid()) or lifedrop_private.has_response(id)
  );
create policy requests_create_own on public.blood_requests
  for insert to authenticated with check (
    requester_id = (select auth.uid()) and status = 'open'
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'requester')
  );
create policy requests_update_own on public.blood_requests
  for update to authenticated
  using (
    requester_id = (select auth.uid()) and status = 'open'
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'requester')
  )
  with check (
    requester_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'requester')
  );

create policy responses_read_related on public.donor_responses
  for select to authenticated using (
    donor_id = (select auth.uid()) or exists (
      select 1 from public.blood_requests where id = request_id and requester_id = (select auth.uid())
    )
  );
create policy responses_create_own on public.donor_responses
  for insert to authenticated with check (
    donor_id = (select auth.uid()) and status = 'volunteered'
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'donor')
  );
create policy responses_update_own on public.donor_responses
  for update to authenticated
  using (
    donor_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'donor')
  )
  with check (
    donor_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'donor')
  );

-- A requester can retrieve active volunteers for their own request. Contact is opt-in.
create function public.request_volunteers(target_request_id uuid)
returns table (donor_id uuid, full_name text, blood_group text, city text, contact_info text, responded_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.blood_group, p.city,
         case when p.share_contact then p.contact_info end,
         d.created_at
  from public.blood_requests r
  join public.donor_responses d on d.request_id = r.id
  join public.profiles p on p.id = d.donor_id
  where r.id = target_request_id and r.requester_id = (select auth.uid()) and d.status = 'volunteered'
  order by d.created_at desc;
$$;
revoke all on function public.request_volunteers(uuid) from public, anon, authenticated;
grant execute on function public.request_volunteers(uuid) to authenticated;

-- Counts for visible requests without disclosing other volunteers' identities.
create function public.request_volunteer_counts(target_request_ids uuid[])
returns table (request_id uuid, volunteer_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, count(d.id)::integer
  from public.blood_requests r
  left join public.donor_responses d on d.request_id = r.id and d.status = 'volunteered'
  where (select auth.uid()) is not null and r.id = any(target_request_ids)
    and (r.status = 'open' or r.requester_id = (select auth.uid()) or lifedrop_private.has_response(r.id))
  group by r.id;
$$;
revoke all on function public.request_volunteer_counts(uuid[]) from public, anon, authenticated;
grant execute on function public.request_volunteer_counts(uuid[]) to authenticated;

-- Keep profiles entirely out of Realtime and omit request descriptions from change payloads.
alter publication supabase_realtime add table
  public.blood_requests (id, status, updated_at),
  public.donor_responses (id, request_id, status, updated_at);

-- Postgres Changes cannot deliver a closed row to a user who loses SELECT visibility.
-- Send a private, payload-free board invalidation so all signed-in viewers can refetch.
create policy lifedrop_receive_board_event on realtime.messages
  for select to authenticated using (
    realtime.topic() = 'lifedrop:request-board'
    and extension = 'broadcast'
    and (select auth.uid()) is not null
  );

create function lifedrop_private.notify_request_closed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send('{}'::jsonb, 'request_closed', 'lifedrop:request-board', true);
  return new;
end;
$$;
revoke all on function lifedrop_private.notify_request_closed() from public, anon, authenticated;

create trigger notify_request_closed
after update of status on public.blood_requests
for each row when (old.status = 'open' and new.status <> 'open')
execute function lifedrop_private.notify_request_closed();

commit;
