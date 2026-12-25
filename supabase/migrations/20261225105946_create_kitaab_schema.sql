create table books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  author text,
  language text not null default 'en-IN',
  status text not null default 'reading' check (status in ('reading', 'paused', 'finished')),
  started_on date not null default current_date,
  finished_on date,
  takeaway text,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table lines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  book_id uuid not null,
  body text not null,
  page text,
  note text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  -- a line can only be attached to a book owned by the same user
  foreign key (book_id, user_id) references books (id, user_id) on delete cascade
);

create table reading_days (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  page int,
  primary key (user_id, day)
);

create table recaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  book_id uuid,
  period text,
  body text not null,
  created_at timestamptz not null default now(),
  foreign key (book_id, user_id) references books (id, user_id) on delete cascade
);

alter table books enable row level security;
alter table lines enable row level security;
alter table reading_days enable row level security;
alter table recaps enable row level security;

create policy "own books" on books for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own lines" on lines for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own days" on reading_days for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own recaps" on recaps for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on books, lines, reading_days, recaps to authenticated;

-- Signed-out visitors get no access to these tables.
revoke all on books, lines, reading_days, recaps from anon;
