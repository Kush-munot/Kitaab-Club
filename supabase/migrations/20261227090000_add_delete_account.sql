-- A reader can delete their own account. Books, lines, reading days and recaps go with it (on delete cascade).

-- Scan counts stay: removing them would give back the daily limit for everyone each time someone deleted an account.
alter table public.scans drop constraint scans_user_id_fkey;

-- security definer: readers cannot touch auth.users themselves. It only ever removes the caller.
create function public.delete_account() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
