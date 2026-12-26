-- Demo booking for the i-vioo "which agent?" page.
-- Busy times are copied from Naiim's Google Calendar by the scheduled team run (service role).
-- Visitors never touch these tables: the demo-booking Edge Function calls the two functions below.

create table public.demo_booking_settings (
  id boolean primary key default true check (id),
  timezone text not null default 'Africa/Tunis',
  weekdays int[] not null default '{1,2,3,4,5}',          -- ISO: 1 = Monday
  start_time time not null default '10:00',
  end_time time not null default '17:00',                 -- last demo ends at or before this time
  duration_minutes int not null default 30 check (duration_minutes between 15 and 120),
  step_minutes int not null default 60 check (step_minutes between 15 and 240),
  days_ahead int not null default 14 check (days_ahead between 1 and 60),
  max_per_day int not null default 4 check (max_per_day between 1 and 20),
  calendar_synced_at timestamptz                          -- no slots are offered when this is missing or too old
);
insert into public.demo_booking_settings default values;

create table public.demo_busy (
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  primary key (starts_at, ends_at),
  check (ends_at > starts_at)
);

create table public.demo_bookings (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  name text not null check (length(name) between 1 and 255),
  email text not null check (length(email) between 3 and 255),
  phone text check (length(phone) <= 40),
  company text check (length(company) <= 255),
  message text check (length(message) <= 4000),
  lang text not null default 'fr' check (lang in ('fr', 'en', 'ar')),
  status text not null default 'booked' check (status in ('booked', 'cancelled')),
  calendar_event_id text,                                  -- filled once the event is in Google Calendar
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create unique index demo_bookings_one_per_slot on public.demo_bookings (starts_at) where status = 'booked';
create index demo_bookings_email on public.demo_bookings (email) where status = 'booked';

alter table public.demo_booking_settings enable row level security;
alter table public.demo_busy enable row level security;
alter table public.demo_bookings enable row level security;
revoke all on public.demo_booking_settings, public.demo_busy, public.demo_bookings from anon, authenticated;
grant select, insert, update, delete on public.demo_booking_settings, public.demo_busy, public.demo_bookings to service_role;

-- Free start times, from tomorrow on.
create function public.demo_free_slots()
returns table (starts_at timestamptz)
language sql stable security invoker set search_path = ''
as $$
  with s as (
    select * from public.demo_booking_settings
    where calendar_synced_at > now() - interval '26 hours'
  ), days as (
    select s.*, d::date as day
    from s, generate_series((now() at time zone s.timezone)::date + 1, (now() at time zone s.timezone)::date + s.days_ahead, interval '1 day') d
    where extract(isodow from d)::int = any (s.weekdays)
  ), slots as (
    select days.*, t at time zone days.timezone as slot
    from days, generate_series(day + start_time, day + end_time - make_interval(mins => duration_minutes), make_interval(mins => step_minutes)) t
  )
  select slot from slots
  where not exists (select 1 from public.demo_busy b
      where b.starts_at < slot + make_interval(mins => duration_minutes) and b.ends_at > slot)
    and not exists (select 1 from public.demo_bookings k
      where k.status = 'booked' and k.starts_at < slot + make_interval(mins => duration_minutes) and k.ends_at > slot)
    and (select count(*) from public.demo_bookings k
      where k.status = 'booked' and (k.starts_at at time zone slots.timezone)::date = slots.day) < max_per_day
  order by slot
$$;

-- Books one slot. Returns 'booked', 'taken', 'already_booked' (one coming demo per e-mail) or 'no_request' (the demo form was not sent first).
create function public.book_demo_slot(p_start timestamptz, p_email text, p_phone text, p_company text, p_message text, p_lang text)
returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
  v_name text;
begin
  perform pg_advisory_xact_lock(hashtext('demo_bookings'));
  select l.name into v_name from public.marketing_leads l
    where l.email = v_email and l.last_seen_at > now() - interval '2 hours';
  if v_name is null then return 'no_request'; end if;
  if exists (select 1 from public.demo_bookings b where b.email = v_email and b.status = 'booked' and b.ends_at > now()) then
    return 'already_booked';
  end if;
  if not exists (select 1 from public.demo_free_slots() f where f.starts_at = p_start) then return 'taken'; end if;
  insert into public.demo_bookings (starts_at, ends_at, name, email, phone, company, message, lang)
  select p_start, p_start + make_interval(mins => s.duration_minutes), v_name, v_email, nullif(p_phone, ''), nullif(p_company, ''), nullif(p_message, ''), p_lang
  from public.demo_booking_settings s;
  return 'booked';
end
$$;

revoke all on function public.demo_free_slots() from public, anon, authenticated;
revoke all on function public.book_demo_slot(timestamptz, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.demo_free_slots() to service_role;
grant execute on function public.book_demo_slot(timestamptz, text, text, text, text, text) to service_role;
