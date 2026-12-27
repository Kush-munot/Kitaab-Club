-- The daily line notification. One row per browser that turned it on.
create table public.push_subscriptions (
  -- Only the browsers' own push services: the sender posts to this address.
  endpoint text primary key check (endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy "own subscriptions" on public.push_subscriptions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.push_subscriptions to authenticated;
revoke all on public.push_subscriptions from anon;

-- The scheduled sender has no signed-in user. These two functions are its only way in, and need PUSH_SECRET
-- (only its SHA-256 is here). No service key is used.
create function public.daily_push(secret text)
returns table (endpoint text, p256dh text, auth text, body text, title text)
language plpgsql security definer set search_path = ''
as $$
begin
  if encode(sha256(convert_to(secret, 'UTF8')), 'hex') <> 'f4cd88c6abea457204e4dd921b1c50957bdc9a748d9976082a5c4f23a58b1bbb' then raise exception 'not allowed'; end if;
  return query
    select s.endpoint, s.p256dh, s.auth, l.body, b.title
    -- at most five browsers a reader
    from (select p.*, row_number() over (partition by p.user_id order by p.created_at desc) as n from public.push_subscriptions p) s
    -- one line of their own, the same on every device, a different one each day
    cross join lateral (
      select x.body, x.book_id from public.lines x where x.user_id = s.user_id
      order by md5(x.id::text || current_date::text) limit 1
    ) l
    join public.books b on b.id = l.book_id
    where s.n <= 5;
end $$;

create function public.drop_push(secret text, gone text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if encode(sha256(convert_to(secret, 'UTF8')), 'hex') <> 'f4cd88c6abea457204e4dd921b1c50957bdc9a748d9976082a5c4f23a58b1bbb' then raise exception 'not allowed'; end if;
  delete from public.push_subscriptions p where p.endpoint = gone;
end $$;

revoke execute on function public.daily_push(text), public.drop_push(text, text) from public;
grant execute on function public.daily_push(text), public.drop_push(text, text) to anon;
