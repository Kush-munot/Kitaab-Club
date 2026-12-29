# Architecture decision records

Read this index before changing how the app works. Each record says what was decided, why, and what you must not break.

| ADR | Decision | Read it when touching |
|---|---|---|
| [0001](0001-stack-and-hosting.md) | Next.js, Supabase, Netlify | dependencies, config, deploys |
| [0002](0002-auth-and-data-access.md) | Row Level Security is the access boundary | sign-in, tables, queries |
| [0003](0003-photos-stay-on-device.md) | Highlights are detected in the browser | capture, highlighting |
| [0004](0004-sarvam-on-the-server.md) | All Sarvam calls go through our API routes | OCR, AI features |
| [0005](0005-ai-never-rewrites-saved-text.md) | AI picks and labels, never rewrites quotes | search, Ask, share, recaps |
| [0006](0006-limiting-sarvam-spend.md) | Daily scan limit (AI text calls are not capped) | API routes, quotas |
| [0007](0007-reading-streak.md) | Streak rules | streak, `reading_days` |
| [0008](0008-journey-and-recaps.md) | Timeline, points, wraps and recaps | journey, gamification, book status, `recaps` |
| [0009](0009-daily-line-notification.md) | Daily line notification, opt-in | push, `public/sw.js`, scheduled functions |
| [0010](0010-book-recommendations.md) | What to read next: themes, Open Library, Prism | recommendations |

## Where things are

| Path | What it is |
|---|---|
| `app/capture/` | Photo, highlight, read, save; or type or speak the line. Before anything is picked it shows the ways in, a photo tip and the two newest lines (`last-saved.tsx`) |
| `app/home/page.tsx` | Today’s line (one a day from the whole library, shown as a line card) and the shelf, which opens books |
| `app/home/delete-account.tsx` | Delete account, from the account menu on Home |
| `app/home/daily-line.tsx`, `lib/push-client.ts`, `public/sw.js` | Turning the daily notification on and showing it |
| `lib/daily-push.ts`, `netlify/functions/` | Sending it |
| `app/install-prompt.tsx` | The install popup |
| `app/journey/` | Tabs: `progress.tsx`, `books.tsx`, `timeline.tsx`; wraps (`wrapped/`, slide shell in `story.tsx`), book story and book wrap (`[id]/wrapped/`), recaps |
| `lib/journey.ts` | Points, levels, badges and wrap figures |
| `app/library/export.tsx`, `lib/export.ts` | Download lines (CSV) or a full backup (JSON) |
| `app/library/import/` | Reading up to 10 old photos |
| `app/library/`, `app/ask/`, `app/home/` | Signed-in screens |
| `app/line-card.tsx` | A saved line: edit, share, translate, listen. Actions sit in a three-dots menu so the words stand out. Up to 3 tags: right of the book and page on desktop (800 px and up), on their own line on phones |
| `app/word-meaning.tsx` | Tap a word to see what it means in that line |
| `app/share-button.tsx`, `lib/share-image.ts` | Share card |
| `app/action.tsx` | Icon-with-label buttons on line cards and the share dialog. Keep the labels: phones have no tooltips |
| `app/mic.tsx`, `app/api/transcribe/` | Voice input. `round` records on a full screen (Ask) |
| `app/ask/` | Chat over saved lines: theme buttons, surprise, typed or spoken questions |
| `app/journey/cover-scan.tsx` | Filling in a new book from its cover |
| `lib/dictate.ts` | Tidying a spoken takeaway (Sarvam Dictate) |
| `lib/prism.ts` | Scoring by Sarvam Prism, for Ask and recommendations |
| `app/journey/recommend.tsx`, `app/api/recommend/`, `lib/open-library.ts` | What should I read next? |
| `app/api/parse/` | Sarvam Parse (OCR) |
| `app/api/ai/` | Tags, Ask, captions, translation, word meaning, speech, cover details, recaps |
| `lib/read-image.ts` | Open a photo, blur check, crop, call Parse |
| `lib/page.ts`, `app/capture/scanner.tsx` | Finding and flattening the page |
| `lib/highlight.ts` | Highlight detection and crop rectangles |
| `lib/books.ts` | Shared types, tag list, streak |
| `lib/language.ts` | The 23 languages, detection by script, which have a voice |
| `supabase/migrations/` | Database schema |

Product plan: [../FEATURES.md](../FEATURES.md). It is the original plan; some details differ from what was built. Setup: [../SETUP.md](../SETUP.md). How book recommendations were chosen: [book recommendations](../book-recommendations.md).

## Checking a change

- `npm run typecheck` and `npm run build`. There is no test suite.
- Signed-in screens need a person to sign in.
- Photo reads cost credits and count against the daily limit.

## Keeping records current

Every change to the project updates these docs before the work is finished.

- **Change within a decision** (a feature, fix or new limit): edit the matching record, and this index if files or folders moved.
- **New decision:** add a record with Status, Context, Decision and Consequences. Number it next in line and add it to the table.
- **Reversed decision:** write a new record and mark the old one "Superseded by NNNN".

These records were written on 26 December 2026, after the decisions, from the code, comments and docs.
