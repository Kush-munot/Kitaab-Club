# 0002. Row Level Security is the access boundary

**Status:** Accepted

## Context
Libraries are private.

## Decision
- Email and password sign-in. Email confirmation is off because Supabase's built-in sender cannot reach the public.
- Every user table has Row Level Security limited to `user_id = auth.uid()`, and nothing is granted to `anon`.
- Pages read and write books, lines and reading days directly with the browser Supabase client. There is no CRUD API of our own.
- Server code checks the user with `getUser()` from `lib/supabase/server.ts`.
- Signed-out visitors are redirected by a `layout.tsx` or page in each private route.

## Consequences
- A new table needs a migration with RLS, a policy and grants. Without them, data leaks or queries fail.
- `lines` references `(book_id, user_id)`, so a line cannot attach to someone else's book.
- `user_id` defaults to `auth.uid()`; the client does not send it.
- Anyone can sign up with any address. See [0006](0006-limiting-sarvam-spend.md).
- `/todos` and the `todos` table are a temporary connection check.
