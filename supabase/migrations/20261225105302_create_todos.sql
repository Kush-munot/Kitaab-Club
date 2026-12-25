-- Temporary table that checks the connection.
create table public.todos (
  id bigint primary key generated always as identity,
  title text not null
);
insert into public.todos (title) values ('Supabase is connected');

alter table public.todos enable row level security;
create policy "anyone can read todos" on public.todos for select to anon, authenticated using (true);
revoke all on public.todos from anon, authenticated;
grant select on public.todos to anon, authenticated;
