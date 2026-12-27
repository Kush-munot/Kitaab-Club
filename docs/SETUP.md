# Run it locally

1. Install Node 20.9 or newer.
2. Copy `.env.example` to `.env.local` and fill in the values. Never commit that file.
3. `npm install`
4. `npm run dev`, then open http://localhost:3000

Capture needs `SARVAM_API_KEY` and a signed-in user.

# Supabase

The app uses the hosted project directly.

1. `npx supabase login`, then `npx supabase link --project-ref namxyowbqqzopvocetkn`
2. Database changes: `npx supabase migration new <name>`, edit the file, preview with `npx supabase db push --dry-run`, then `npx supabase db push`
3. Auth settings live in `supabase/config.jsonc`: preview with `npx supabase config diff`, then `npx supabase config push`

# Scan limit

Each user can read 10 photos a day, and everyone together 50 (India time). Change both numbers with a new migration that replaces `claim_scan()`.

# Deploy on Netlify

1. In Netlify, add a new project from the GitHub repo. It detects Next.js.
2. Add the environment variables `SARVAM_API_KEY` (mark it secret), `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then deploy.
3. In `supabase/config.jsonc`, change `site_url` and the redirect URL to the Netlify address, then run `npx supabase config push`.

# Daily line notification

Netlify and `.env.local` need `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (secret) and `PUSH_SECRET` (secret). Make the key pair with `npx web-push generate-vapid-keys`. The database holds only the hash of `PUSH_SECRET`, written into `supabase/migrations/20261227100000_add_daily_line_push.sql`: on your own project, or to change it, replace that hash in a new migration that redefines `daily_push()` and `drop_push()`. See [adr/0009](adr/0009-daily-line-notification.md).

# Sign-in

Email and password, with no confirmation email, so anyone can create an account with any address.
Password reset sends an email. Supabase's built-in sender only delivers to your own team's addresses, at 2 emails an hour, so set up your own SMTP sender before others need it.
