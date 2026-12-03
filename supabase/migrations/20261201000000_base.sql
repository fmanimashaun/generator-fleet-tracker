-- Generator Fleet Tracker: base schema.
-- Ported from a spreadsheet that tracked generator run hours, servicing and faults.
-- All business rules that decide maintenance status live here, on the server.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------

create table public.sites (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  city        text not null,
  created_at  timestamptz not null default now()
);

-- Who can do what. Every signed-in user has exactly one profile row.
--   facilities_admin : sees every site, records maintenance, edits the register
--   site_lead        : sees only their own site, records meter readings and observations
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null,
  role        text not null check (role in ('facilities_admin', 'site_lead')),
  site_id     uuid references public.sites (id),
  created_at  timestamptz not null default now(),
  constraint site_lead_has_site check (role <> 'site_lead' or site_id is not null)
);

-- ---------------------------------------------------------------------------
-- Generator register (one row per generator)
-- ---------------------------------------------------------------------------

create table public.generators (
  id                      uuid primary key default gen_random_uuid(),
  code                    text not null unique check (code ~ '^GEN-[A-Z0-9]{2,6}$'),
  site_id                 uuid not null references public.sites (id),
  brand                   text,
  model                   text,
  rating_kva              numeric check (rating_kva > 0),
  engine_serial           text,
  commissioned_on         date,
  warranty_expires_on     date,
  warranty_expires_hours  numeric check (warranty_expires_hours > 0),
  service_interval_hours  numeric not null default 200 check (service_interval_hours > 0),
  overhaul_review_hours   numeric check (overhaul_review_hours > 0),
  retired_on              date,
  notes                   text,
  created_at              timestamptz not null default now()
);

-- Meter readings. The latest reading is the generator's current run hours.
create table public.meter_readings (
  id            uuid primary key default gen_random_uuid(),
  generator_id  uuid not null references public.generators (id),
  read_on       date not null,
  run_hours     numeric not null check (run_hours >= 0),
  recorded_by   uuid references auth.users (id) default auth.uid(),
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Maintenance log (append only)
-- ---------------------------------------------------------------------------

-- Only run_in, routine and major change the lube oil and oil filter, so only
-- they reset the preventive-maintenance (PM) clock. Repairs, inspections and
-- top-ups are logged but do not reset it.
create table public.maintenance_events (
  id              uuid primary key default gen_random_uuid(),
  generator_id    uuid not null references public.generators (id),
  performed_on    date,
  run_hours       numeric check (run_hours >= 0),
  service_type    text not null check (service_type in ('run_in', 'routine', 'major', 'repair', 'inspection', 'top_up')),
  work_done       text,
  vendor          text,
  cost_ngn        numeric check (cost_ngn >= 0),
  notes           text,
  resets_pm_clock boolean generated always as (service_type in ('run_in', 'routine', 'major')) stored,
  recorded_by     uuid references auth.users (id) default auth.uid(),
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Observations log (faults and findings)
-- ---------------------------------------------------------------------------

create table public.observations (
  id            uuid primary key default gen_random_uuid(),
  generator_id  uuid not null references public.generators (id),
  reported_on   date not null default current_date,
  description   text not null check (length(trim(description)) > 0),
  severity      text not null check (severity in ('low', 'medium', 'high', 'critical')),
  reported_by   text not null,
  status        text not null default 'open' check (status in ('open', 'in_progress', 'closed')),
  action_taken  text,
  resolved_on   date,
  notes         text,
  recorded_by   uuid references auth.users (id) default auth.uid(),
  created_at    timestamptz not null default now(),
  constraint closed_needs_date check (status <> 'closed' or resolved_on is not null),
  constraint resolved_after_reported check (resolved_on is null or resolved_on >= reported_on)
);

create index on public.meter_readings (generator_id, read_on desc, created_at desc);
create index on public.maintenance_events (generator_id);
create index on public.observations (generator_id, status);

-- ---------------------------------------------------------------------------
-- Helpers used by the security policies
-- ---------------------------------------------------------------------------

create or replace function public.current_role_name() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.current_site_id() returns uuid
language sql stable security definer set search_path = public as $$
  select site_id from public.profiles where id = auth.uid()
$$;

create or replace function public.can_see_generator(gen uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case public.current_role_name()
    when 'facilities_admin' then true
    when 'site_lead' then exists (
      select 1 from public.generators g where g.id = gen and g.site_id = public.current_site_id())
    else false
  end
$$;

-- ---------------------------------------------------------------------------
-- Maintenance status (the spreadsheet's Dashboard, as a view)
-- ---------------------------------------------------------------------------

-- Status order matters; the first rule that matches wins:
--   No reading            -> not_commissioned
--   hours since PM < 0    -> record_error      (a PM was logged above the meter)
--   never had a PM and hours >= interval -> never_serviced
--   has PMs but none recorded run hours  -> baseline_missing
--   >= 2 x interval       -> critical_overdue
--   >= 1 x interval       -> overdue
--   >= 0.8 x interval     -> due_soon
--   otherwise             -> ok
create or replace view public.generator_status
with (security_invoker = true) as
with latest_reading as (
  select distinct on (generator_id) generator_id, run_hours, read_on
  from public.meter_readings
  order by generator_id, read_on desc, created_at desc
),
pm as (
  select generator_id,
         count(*) filter (where resets_pm_clock)                         as pm_services,
         count(*) filter (where not resets_pm_clock)                     as non_pm_events,
         max(run_hours) filter (where resets_pm_clock)                   as last_pm_hours
  from public.maintenance_events
  group by generator_id
),
open_obs as (
  select generator_id, count(*) as open_observations
  from public.observations
  where status in ('open', 'in_progress')
  group by generator_id
),
base as (
  select g.id as generator_id, g.code, g.site_id, s.name as site_name, g.rating_kva,
         g.service_interval_hours, g.overhaul_review_hours,
         r.run_hours as current_run_hours, r.read_on as last_reading_on,
         coalesce(pm.pm_services, 0)   as pm_services,
         coalesce(pm.non_pm_events, 0) as non_pm_events,
         pm.last_pm_hours,
         coalesce(o.open_observations, 0) as open_observations
  from public.generators g
  join public.sites s on s.id = g.site_id
  left join latest_reading r on r.generator_id = g.id
  left join pm on pm.generator_id = g.id
  left join open_obs o on o.generator_id = g.id
  where g.retired_on is null
),
calc as (
  select b.*,
         -- With no PM ever, the clock runs from zero (commissioning).
         case
           when b.current_run_hours is null then null
           when b.pm_services = 0 then b.current_run_hours
           when b.last_pm_hours is null then null
           else b.current_run_hours - b.last_pm_hours
         end as hours_since_pm
  from base b
)
select c.*,
       case when c.hours_since_pm is null then null
            else round(c.hours_since_pm / c.service_interval_hours, 3) end as interval_used,
       case when c.current_run_hours is null then null
            when c.pm_services = 0 then c.service_interval_hours
            when c.last_pm_hours is null then null
            else c.last_pm_hours + c.service_interval_hours end as next_pm_due_hours,
       case
         when c.current_run_hours is null                                   then 'not_commissioned'
         when c.pm_services > 0 and c.last_pm_hours is null                 then 'baseline_missing'
         when c.hours_since_pm < 0                                          then 'record_error'
         when c.pm_services = 0 and c.hours_since_pm >= c.service_interval_hours then 'never_serviced'
         when c.hours_since_pm >= 2 * c.service_interval_hours              then 'critical_overdue'
         when c.hours_since_pm >= c.service_interval_hours                  then 'overdue'
         when c.hours_since_pm >= 0.8 * c.service_interval_hours            then 'due_soon'
         else 'ok'
       end as pm_status,
       case
         when c.overhaul_review_hours is null or c.current_run_hours is null then null
         when c.current_run_hours >= c.overhaul_review_hours                then 'review_due'
         when c.current_run_hours >= 0.8 * c.overhaul_review_hours          then 'approaching_review'
         else 'ok'
       end as life_status
from calc c;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.sites              enable row level security;
alter table public.profiles           enable row level security;
alter table public.generators         enable row level security;
alter table public.meter_readings     enable row level security;
alter table public.maintenance_events enable row level security;
alter table public.observations       enable row level security;

-- Sites: admins see all; site leads see their own.
create policy sites_read on public.sites for select to authenticated
  using (public.current_role_name() = 'facilities_admin' or id = public.current_site_id());

-- Profiles: everyone reads their own; admins read all.
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.current_role_name() = 'facilities_admin');

-- Generators: read by visibility; only admins change the register.
create policy generators_read on public.generators for select to authenticated
  using (public.can_see_generator(id));
create policy generators_admin_write on public.generators for all to authenticated
  using (public.current_role_name() = 'facilities_admin')
  with check (public.current_role_name() = 'facilities_admin');

-- Meter readings: anyone who can see the generator can read and add a reading.
-- A reading may not go backwards.
create policy readings_read on public.meter_readings for select to authenticated
  using (public.can_see_generator(generator_id));
create policy readings_insert on public.meter_readings for insert to authenticated
  with check (public.can_see_generator(generator_id));

-- Maintenance log: read by visibility; only admins write; append only (no update/delete policy).
create policy maintenance_read on public.maintenance_events for select to authenticated
  using (public.can_see_generator(generator_id));
create policy maintenance_admin_insert on public.maintenance_events for insert to authenticated
  with check (public.current_role_name() = 'facilities_admin');

-- Observations: read and report by visibility; status changes by admins only.
create policy observations_read on public.observations for select to authenticated
  using (public.can_see_generator(generator_id));
create policy observations_insert on public.observations for insert to authenticated
  with check (public.can_see_generator(generator_id) and status = 'open');
create policy observations_admin_update on public.observations for update to authenticated
  using (public.current_role_name() = 'facilities_admin')
  with check (public.current_role_name() = 'facilities_admin');

-- ---------------------------------------------------------------------------
-- Integrity rules enforced in the database
-- ---------------------------------------------------------------------------

-- A meter reading may not be lower than the latest one.
create or replace function public.reject_backwards_reading() returns trigger
language plpgsql security definer set search_path = public as $$
declare latest numeric;
begin
  select run_hours into latest from public.meter_readings
   where generator_id = new.generator_id
   order by read_on desc, created_at desc limit 1;
  if latest is not null and new.run_hours < latest then
    raise exception 'Run hours % are lower than the latest reading %', new.run_hours, latest
      using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger meter_readings_not_backwards
  before insert on public.meter_readings
  for each row execute function public.reject_backwards_reading();

grant usage on schema public to authenticated;
grant select on public.sites, public.profiles, public.generators, public.meter_readings,
                public.maintenance_events, public.observations, public.generator_status to authenticated;
grant insert, update on public.generators to authenticated;
grant insert on public.meter_readings, public.maintenance_events, public.observations to authenticated;
grant update on public.observations to authenticated;
