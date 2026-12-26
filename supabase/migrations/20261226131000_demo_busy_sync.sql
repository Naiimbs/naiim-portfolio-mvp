-- Replaces the busy times in one step: [["start","end"], ...] as read from Google Calendar.
create function public.set_demo_busy(p_busy jsonb)
returns int
language plpgsql security invoker set search_path = ''
as $$
declare
  n int;
begin
  delete from public.demo_busy where true;
  insert into public.demo_busy (starts_at, ends_at)
  select distinct (b->>0)::timestamptz, (b->>1)::timestamptz from jsonb_array_elements(p_busy) b;
  get diagnostics n = row_count;
  update public.demo_booking_settings set calendar_synced_at = now() where id;
  return n;
end
$$;
revoke all on function public.set_demo_busy(jsonb) from public, anon, authenticated;
grant execute on function public.set_demo_busy(jsonb) to service_role;
