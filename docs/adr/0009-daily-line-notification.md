# 0009. Daily line notification

**Status:** Accepted

## Context
Saved lines are rarely revisited. A reminder should be something the reader asks for.

## Decision
- Web Push, off until turned on in the account menu on Home (`app/home/daily-line.tsx`). `public/sw.js` only shows the notification.
- One of the reader's own lines, chosen by the database (no model), at 8 am India time. The time is not configurable.
- `netlify/functions/daily-line.mts` is a scheduled function that runs `lib/daily-push.ts`.
- The sender has no signed-in user. It reads through `daily_push()` and `drop_push()`, `security definer` functions that need `PUSH_SECRET`; the migration holds only its hash. No service key.
- `push_subscriptions` accepts only the browser push services' addresses, since the sender posts to them.
- Signing out unsubscribes the browser. Deleting the account removes its rows.

## Consequences
- Netlify needs `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `PUSH_SECRET` (values in `.env.local`). Changing the VAPID keys breaks existing subscriptions; changing `PUSH_SECRET` needs a new migration with its hash.
- On iPhone it works only when the app is on the home screen (iOS 16.4 or later).
- The line's text can show on a locked screen.
- A scheduled function has 30 seconds, enough for a small number of readers only. Scheduled functions run on published deploys, not locally.
