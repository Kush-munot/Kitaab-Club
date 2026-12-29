# Book recommendations: implementation plan

**Status:** built on 29 December 2026, differently from the plan below. [ADR 0010](adr/0010-book-recommendations.md) is what the app does: themes from the saved lines, Open Library searched from the browser, Sarvam to pick and summarise. The rest of this page is the plan and trial as they were.

**Trial, 28 December 2026:** TasteDive's security service (Cloudflare) refused the request with HTTP 403, from the owner's computer with a key. The same address works in the owner's browser, so scripts are what it refuses, and the app's server would likely be refused too. The trial can read a reply saved from the browser; the app cannot work this way, so the TasteDive steps below need TasteDive to allow our server, or another way. With a reply saved from the browser, Prism's top 3 of TasteDive's 20 (Think and Grow Rich, Unlimited Power, Secrets of the Millionaire Mind) left out the Indonesian books TasteDive suggested after mistaking the Hindi book for "Merantau ke Deli". Only 10 of the 20 had a description, sent as `description`. Prism took 0.5 s. Open Library candidates with the same ranking (`openlibrary` as the script's second argument) gave Think and Grow Rich, The Science of Getting Rich and The Richest Man in Babylon. All 19 candidates came from Rich Dad Poor Dad alone, because Open Library did not find the Hindi book "Safalta ke Saral Mantra". Finding candidates took 16.8 s against Prism's 0.4 s, so the app would have to prepare suggestions in the background and keep them. Searching Open Library by the themes on the lines instead (`tags`) took 10.9 s and gave Atomic Habits, Control Your Mind and Master Your Feelings and A Gentle Reminder. It uses the Hindi book's lines too, and sends Open Library theme words only.

## What the reader gets

A **What should I read next?** button on Journey (Progress tab). It shows up to 3 books, each with:

- the title, with author and cover
- two sentences on what it is about, labelled "Summary by AI"
- the reader's own saved line it matched, word for word
- a link to the source of the description, and credit to TasteDive

It appears once the reader has 5 or more saved lines. Nothing runs until they tap.

## How it works

| Step | Who | What |
|---|---|---|
| 1. Pick seeds | our database | The 2 books with the most lines |
| 2. Find candidates | TasteDive `/api/similar`, 1 request | Both titles in one call, books only, with descriptions. Drop books already on the shelf |
| 3. Rank | Sarvam Prism, 1 request | Would this reader, given their lines and themes, like this book? Keep the top 3 |
| 4. Match a line | Sarvam Prism, 1 request | Which saved line fits each of the 3 |
| 5. Author and cover | Open Library, 3 requests | TasteDive sends neither. Show the book without them if not found |
| 6. Summarise | Sarvam 105B, 1 call | Two sentences per book, from the description only |

The app, not the model, puts the saved line on screen ([ADR 0005](adr/0005-ai-never-rewrites-saved-text.md)). Prism only scores. If 105B fails, show the books without summaries.

## TasteDive: what we know

From its [legacy API page](https://tastedive.com/read/api), as copied by the owner on 28 December 2026.

- A requested key allows **300 requests an hour**, shared by all readers. At one request a run, that is 300 runs.
- The page calls this the **legacy** API, supported "until full migration" to Qloo. It could end.
- A result has a name, a type and, with `info=1`, a description and a Wikipedia link. **No author or cover.**
- It says nothing about **commercial use or storing results**. Check before charging for Kitaab Club.
- It says nothing about **Indian-language books**. The trial will show.
- The key goes in the address (`k=`), so request addresses must never be logged.

## Privacy

TasteDive and Open Library receive book titles only. Saved lines go to Sarvam, as they already do for Ask.

## Code changes

| File | Change |
|---|---|
| `lib/tastedive.ts` (new) | The similar-books call, with `TASTEDIVE_API_KEY` |
| `lib/prism.ts` | A second scoring function with wording for books. Ask's stays as it is |
| `app/api/recommend/route.ts` (new) | Checks the user, runs steps 1 to 6 |
| `app/journey/recommend.tsx` (new), `progress.tsx` | Button, progress, the 3 cards, errors |
| `docs/adr/0010-book-recommendations.md` (new), ADR index | Record the decision when built |

No database change. `TASTEDIVE_API_KEY` goes in `.env.local` and Netlify, never with a `NEXT_PUBLIC_` prefix.

## When things go wrong

| Case | What the reader sees |
|---|---|
| Nothing found for the seeds, or nothing new | "Nothing new to suggest yet. Save lines from more books." |
| Hourly limit reached or TasteDive down | "Suggestions aren't available right now. Try later." |

## Build order

**0. Trial first.** `scripts/recommend-trial.mjs` reads the reader's JSON backup (Library, Export), prints TasteDive's own first 3 beside Prism's top 3, and times both.

```
node --env-file=.env.local scripts/recommend-trial.mjs <backup.json>
```

Go on only if:

- TasteDive recognises at least one of the reader's books
- the Prism list is clearly better than TasteDive's own, judged by the owner

If books are not found, try Open Library for candidates instead (search by subject and author; slower, no "similar books"). If Prism is no better, drop step 3.

1. `lib/tastedive.ts` and the route.
2. The card on Journey.
3. ADR 0010, type check, build, check in the browser.

## Needed from the owner

- A key from [TasteDive](https://tastedive.com/account/api_access), added to `.env.local` as `TASTEDIVE_API_KEY`.
- A JSON backup from Library, Export. It holds saved lines, so it is kept out of git.
