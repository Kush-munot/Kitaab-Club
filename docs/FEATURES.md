# Kitaab Club: features, moat and user journey

*Padho. Save karo. Share karo.*

Status: plan for the Sarvam Year-End Hackathon, written 25 Dec 2026. For what is built, see the [README](../README.md).
Track: read more books. Submissions close 30 Dec.

## 1. Problem

You like a line in a physical book. You photograph it or type it into a notes app. Later you can't find it, and you rarely go back to it.

## 2. Product

An installable webapp (PWA) with one loop: **capture, find, return**.

> Read, snap the highlight, keep your streak, share the card, and later ask for the line back.

**Who it's for:** people who read physical books, in English or an Indian language.

## 3. Features

Priority: **P0** ships or there is no demo, **P1** makes it stand out, **P2** only if time remains.

| # | Feature | Priority | Sarvam product |
|---|---|---|---|
| F1 | Add a book from its cover | P1 | Parse, Sarvam-105B |
| F2 | Capture highlighted lines | P0 | Parse |
| F3 | Library with auto tags and search | P0 | Sarvam-105B |
| F4 | Ask your library | P0 typed, P1 voice | Sarvam-105B, Saaras |
| F5 | Camera roll rescue | P1 | Parse |
| F6 | Reading log and streak | P0 | none |
| F7 | Share card | P0 | Sarvam-105B (caption) |
| F8 | Translate a line | P1 | Sarvam-Translate |
| F9 | Shloka / Doha mode | P1 | Parse, Sarvam-Translate |
| F10 | Three badges | P2 | none |
| F11 | Listen to a line | P2 | Bulbul |
| F12 | Reading journey timeline | P1 | Saaras (voice takeaway) |
| F13 | Recaps and summaries | P1 | Sarvam-105B |

### F1. Add a book from its cover
- **User does:** snaps the cover.
- **App does:** reads the text, suggests title, author and language.
- **User confirms or edits.** Typing the details by hand always works.
- **Done when:** a book can be added in under 15 seconds.

### F2. Capture highlighted lines
Two ways in, with different rules.

**Take a photo (in the app)**
- The user takes the photo, then highlights the lines on screen with a finger. A physical marker on the page is detected and pre-selected.
- **Passage runs onto the next page?** Tap **Add next page**, photograph it and highlight the rest. The two parts are joined into one saved line, with a page range such as 84-85. Up to 2 pages.

**Upload from gallery**
- The lines must already be highlighted in the image, with a marker on the page or the phone's photo editor.
- The app detects the highlight. If it finds none, it asks the user to highlight the photo and upload it again.
- A passage across 2 pages can be uploaded as 2 photos, in order.

**Both**
- Only the highlighted regions are sent to Parse.
- **Review screen:** text beside the photo, editable (check the join between pages), with page number and an optional note.
- **Edge cases:** blurry photo (ask for a retake), job fails (keep the photo in the browser, offer retry).
- **Done when:** a clear photo becomes a saved line without retyping.

### F3. Library with auto tags and search
- Lines are grouped by book. Sarvam-105B adds 2 or 3 theme tags, once, when a line is saved, from a fixed tag list, with a small output limit.
- Search itself runs on the database and uses no AI model.
- Search by word, tag, book or language. No folders to manage.
- The saved text is never rewritten by the AI.

### F4. Ask your library
- **User asks:** "I'm nervous about my new job. What did I save?"
- **App does:** sends the question and the user's saved lines to Sarvam-105B, which returns the IDs of the matching lines.
- **App shows:** those lines word for word from the database, with book and page. If nothing fits, it says so.
- Voice input uses Saaras.

### F5. Camera roll rescue
- Upload up to 10 old page photos at once.
- Gallery rules from F2 apply: photos need highlighted lines. Unmarked ones are listed so the user can mark and re-upload them.
- The user reviews the results one by one.

### F6. Reading log and streak
- One tap: **I read today.** Page number is optional.
- One streak freeze a week.
- Home shows a "today's line" card from the user's own library.

### F7. Share card
- A story-sized image with the line, book, streak and app name, drawn in the browser from templates, so the quote stays word for word.
- Sarvam-105B suggests an optional caption, which the user can edit.
- **Share** opens the phone's share sheet where supported. **Download image** works everywhere.
- Nothing is posted without the user's action.

### F8. Translate a line
- A button on each saved line. The result is labelled as machine translation.
- Formal style only.

### F9. Shloka / Doha mode
- Card with the original, meaning, and reference (chapter and verse).
- Uses the book's own translation when the page has one.
- At review, the text is shown beside the photo for checking.

### F10. Badges
First Line, 7-Day Streak, Finisher.

### F11. Listen
Bulbul, for supported languages only. No Sanskrit voice was found, so shlokas have no audio unless testing shows a Hindi voice reads them well.

### F12. Reading journey timeline
- A timeline by month: books **started**, lines saved, streak milestones, books **paused** or **finished**.
- Each book has a status (reading, paused, finished) with its dates. Past books can be added with older dates.
- On finishing a book, the app asks one question: **What did you take from it?** Answer by typing or voice, or skip.
- Tapping a book shows its own story: start date, saved lines, notes, takeaway, finish date.
- **Done when:** the timeline builds itself from normal use, with no extra logging.

### F13. Recaps and summaries
- **Book recap:** themes and lessons drawn from the user's saved lines, notes and takeaway.
- **Monthly and year in books:** books started and finished, days read, top themes, a favourite line the user picks. Shareable as a card.
- **Rule:** recaps summarise what the user saved, not the whole book, and are labelled that way. The AI must not fill gaps from its own memory of the book.
- Counts and dates come from the database, not from the AI.
- With fewer than 3 saved lines, show the lines and takeaway without a summary.
- The user can edit or delete any recap.

## 4. User journey

**Riya, day 1**
1. Opens the link and signs in.
2. Snaps her book's cover.
3. Snaps a highlighted page, checks the text and saves.
4. Streak shows 1. She downloads a share card for her story.

**Day 2 to 7**
1. Opens the app, sees one of her old lines.
2. Taps "I read today" or captures a new line.
3. Gets the 7-Day Streak badge.

**Weeks later**
She asks, "that line about starting before you're ready?" and gets it back with book and page.

**Finishing a book**
She marks it finished, says what she took from it, reads the recap and sees the book land on her timeline.

## 5. Screens

```
HOME                        CAPTURE REVIEW
+-----------------------+   +-----------------------+
| Kitaab Club   Streak 7|   | [photo with crop box] |
| Today's line          |   |-----------------------|
| "..."  - Book, p.84   |   | Extracted text (edit) |
| [ I read today ]      |   | Book v    Page [  ]   |
| [ + Capture ]         |   | Note [             ]  |
| Home  Library  Ask    |   | [Retake]      [Save]  |
+-----------------------+   +-----------------------+

LIBRARY                     ASK
+-----------------------+   +-----------------------+
| Search [            ] |   | What's on your mind?  |
| #courage #work #love  |   | [ type...       ] (mic)|
| Book A        12 lines|   |-----------------------|
| Book B         4 lines|   | "..."  Book A, p.31   |
| [ Import old photos ] |   | [Share] [Translate]   |
+-----------------------+   +-----------------------+

JOURNEY                     BOOK STORY
+-----------------------+   +-----------------------+
| 2026     [Year recap] |   | Book A      Finished  |
| Dec                   |   | 2 Dec  - 21 Dec       |
|  o Finished Book A    |   |-----------------------|
|  | "My takeaway..."   |   | What I took from it   |
|  o 7-day streak       |   | Recap from my lines   |
|  o Started Book B     |   | 12 saved lines  >     |
| Nov                   |   | [Edit]  [Share card]  |
+-----------------------+   +-----------------------+
```

Bottom navigation: Home, Library, Journey, Ask.

## 6. Moat

**Saving a highlight from a photo is not new.** Readwise detects marker highlights, and apps such as Highlighted and Bright Passages scan book pages. So capture alone won't set us apart.

What can:

| Edge | Why it matters | How hard to copy |
|---|---|---|
| Indian-language first, including shlokas and dohas | Serves readers we expect English-first tools to serve less well | Medium |
| Ask by situation, typed or spoken | Solves "where was that line?" | Low to medium |
| Camera roll rescue | A full library on day one | Low |
| Habit loop with share cards | Brings people back and brings others in | Low |
| Your own growing library and streak | The longer you use it, the more you'd lose by leaving | Grows with time |

Honestly, a hackathon app has no strong technical moat. The case to judges is a sharp problem, good Indian-language quality and a loop that works. The long-term moat would be user libraries and a community, neither of which exists yet.

## 7. Technical outline

- **Stack:** Next.js PWA, Supabase (Auth and Postgres, with row level security so users see only their own data), Vercel for hosting.
- **Images are not stored.** A photo stays in the browser until the line is saved or discarded. Only highlighted crops are sent to Sarvam. No file storage is needed.
- **API key:** server only, in environment variables.
- **Data:** `users`, `books` (title, author, language, status, started_on, finished_on, takeaway), `recaps` (period or book, text), `lines` (book, text, page, note, tags), `reading_days` (date, page).
- **Parse jobs are asynchronous:** show progress while polling.
- **Privacy:** libraries are private. Users can delete lines and their account.
- **Metrics:** signups, pages scanned, return visits, feedback button.

## 8. Cost

Signup gives ₹100 in credits. Parse costs ₹0.50 per page, so at most 200 pages, less whatever other calls use. Set a daily scan limit per user and stitch a page's crops into one image.

## 9. Risks

| Risk | Plan |
|---|---|
| Highlight detection fails in poor light or on yellowed paper | Test first; on-screen highlighting as fallback for camera photos |
| Sanskrit conjuncts or accents misread | Editable review step |
| Parse is slow | Progress state; queue batch uploads |
| Credits run out during judging | Daily limits; preloaded demo account |
| Too much scope | Drop P2, then P1 |

## 10. Plan

| Date | Goal |
|---|---|
| 25 Dec | Repo, PWA skeleton, highlight test |
| 26 Dec | Capture and review |
| 27 Dec | Login, library, tags |
| 28 Dec | Ask, streak, share card, journey timeline |
| 29 Dec | Recaps, other P1 features, polish, demo video |
| 30 Dec | Submit |

Commit every day; the hackathon asks for it.

## 11. To confirm

- Final submission format (to be shared on Discord).
- Track list and judging details.
- Highlight and Sanskrit accuracy on real photos.
