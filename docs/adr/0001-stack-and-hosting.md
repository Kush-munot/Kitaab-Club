# 0001. Next.js, Supabase and Netlify

**Status:** Accepted

## Context
A hackathon web app (Sarvam Year-End Hackathon, submissions close 30 December 2026) used mainly on phones.

## Decision
- Next.js 16 (App Router) with React 19 and plain CSS.
- Supabase for sign-in and Postgres, using the hosted project directly.
- Netlify for hosting (`netlify.toml`, Node 22). `FEATURES.md` still says Vercel; Netlify is what is configured.
- Few dependencies.

## Consequences
- This Next.js version differs from older ones. Read `node_modules/next/dist/docs/` first. Request middleware is `proxy.ts`.
- The app has a web manifest but no service worker, so it does not work offline.
- `supabase db push` and `config push` change the live project. Ask the owner first.
