# 0002. Row Level Security is the access boundary

**Status:** Accepted

## Context
Libraries are private.

## Decision
- Email and password sign-in. Email confirmation is off because Supabase's built-in sender cannot reach the public.
- Every user table has Row Level Security limited to `user_id = auth.uid()`, and nothing is granted to `anon`.
- Pages read and write books, lines and reading days directly with the browser Supabase client. There is no CRUD API of our own.
- **Export** (Library) builds the reader's files in the browser with the same client, so Row Level Security decides what is in them. CSV has the lines; the JSON backup has books, lines, reading days and recaps. There is no restore from a file yet. CSV cells that a spreadsheet would run as a formula get a leading apostrophe; the backup keeps the exact text.
- **Delete account** (Home, account menu) calls `delete_account()`, a `security definer` function that removes only the caller from `auth.users`; their rows cascade. The reader types DELETE first. Scan counts are kept (the `scans` foreign key was dropped) so that deleting accounts cannot reset the daily limit. No service key is used.
- Server code checks the user with `getUser()` from `lib/supabase/server.ts`.
- Signed-out visitors are redirected by a `layout.tsx` or page in each private route.

## Consequences
- A new table needs a migration with RLS, a policy and grants. Without them, data leaks or queries fail.
- `lines` references `(book_id, user_id)`, so a line cannot attach to someone else's book.
- `user_id` defaults to `auth.uid()`; the client does not send it.
- Anyone can sign up with any address. See [0006](0006-limiting-sarvam-spend.md).
- `/todos` and the `todos` table are a temporary connection check.
