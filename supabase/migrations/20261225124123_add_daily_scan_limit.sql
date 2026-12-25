-- Sarvam calls cost credits, so photo reads are capped per day (India time).
create table public.scans (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  used int not null default 0,
  primary key (user_id, day)
);
create index scans_day_idx on public.scans (day);

-- No policies and no grants: only claim_scan() below may touch this table.
alter table public.scans enable row level security;
revoke all on public.scans from anon, authenticated;

-- Counts one scan for the signed-in user. False means a limit is reached.
create function public.claim_scan() returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'Asia/Kolkata')::date;
  mine int;
  everyone int;
begin
  if me is null then return false; end if;
  -- One claim at a time, so parallel requests cannot slip past the limits.
  perform pg_advisory_xact_lock(hashtext('claim_scan'));
  select coalesce(sum(used) filter (where user_id = me), 0), coalesce(sum(used), 0)
    into mine, everyone from public.scans where day = today;
  if mine >= 10 or everyone >= 50 then return false; end if;
  insert into public.scans (user_id, day, used) values (me, today, 1)
    on conflict (user_id, day) do update set used = public.scans.used + 1;
  return true;
end $$;

revoke execute on function public.claim_scan() from public, anon;
grant execute on function public.claim_scan() to authenticated;
