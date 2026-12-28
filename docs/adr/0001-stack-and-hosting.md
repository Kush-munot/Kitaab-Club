# 0001. Next.js, Supabase and Netlify

**Status:** Accepted

## Context
A hackathon web app (Sarvam Year-End Hackathon, submissions close 30 December 2026) used mainly on phones.

## Decision
- Next.js 16 (App Router) with React 19 and plain CSS.
- Supabase for sign-in and Postgres, using the hosted project directly.
- Netlify for hosting (`netlify.toml`, Node 22). `FEATURES.md` still says Vercel; Netlify is what is configured.
- Few dependencies.
- Installable as an app: the manifest (`app/manifest.ts`) plus a popup (`app/install-prompt.tsx`) shown on Home only, once a visit and at most twice in all on a browser (counted in `localStorage`), because showing it on every page annoyed. Chrome, Edge and Android get an Install button; iPhones get the Share steps.

## Consequences
- This Next.js version differs from older ones. Read `node_modules/next/dist/docs/` first. Request middleware is `middleware.ts`, not Next 16's `proxy.ts`: Netlify's Next plugin could not package the Node.js proxy when deploying from Windows. `middleware` is deprecated (the build warns) and runs on the edge runtime; move back once the plugin handles `proxy`.
- The repo is linked to Netlify, so every push to `main` deploys the live site: ask the owner before pushing. Manual CLI deploys (used briefly on 26 Dec 2026) need a clean copy with only the `NEXT_PUBLIC_` values in `.env.production.local` (`netlify build --offline`, then `netlify deploy --no-build --prod`). A plain `netlify deploy --build` puts masked placeholders into the browser bundle and copies `.env.local`, secrets included, into the server function.
- The service worker (`public/sw.js`) only shows notifications ([0009](0009-daily-line-notification.md)) and caches nothing, so the app does not work offline.
- `supabase db push` and `config push` change the live project. Ask the owner first.
