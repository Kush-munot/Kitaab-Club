# 0008. Journey, points, wraps and recaps

**Status:** Accepted

## Context
The timeline should build itself from normal use.

## Decision
- Journey has three tabs, kept in the address hash: Progress (level, streak, wraps, badges), Books (reading, paused, finished, add a book) and Timeline.
- A book is finished only when the reader says so: **Mark finished** on the Books tab, or the status on the book page. The sheet shows the badge and points it will add, worked out before saving.
- The timeline is computed in the browser from `books`, `lines` and `reading_days`: lines by day, books started and finished, badges on the day earned, month summaries. Nothing extra is logged.
- Points, levels, the weekly goal, badges and wraps are computed in `lib/journey.ts` from saved rows. Nothing is stored and no model is called for them.
- Points: 10 a line, 5 a day read, 50 a finished book, 50 a week with 5 or more days read. Five levels and eight badges; the reader type comes from the most used tag.
- Adding a book can start from its cover (`app/journey/cover-scan.tsx`): Parse reads it, Sarvam 105B suggests title, author and language, and the reader checks them before adding. Nothing is saved from the scan by itself.
- Wraps (`app/journey/wrapped/[period]`): weekly is one screen; monthly and yearly are stories. They always cover the current period. The week (Monday to Sunday, India time) is always open, the month from the 25th, the year from 18 December. Outside those dates the month and year are locked, and past ones cannot be reopened.
- A finished book has its own wrap (`app/journey/[id]/wrapped`). It opens after **Mark finished** (or saving the status as finished on the book page) and stays linked from the book page. It is never locked, and is counted from saved rows with no model call. Days read are those between the start and finish dates, since reading days are not logged per book; no length is shown if the start is not before the finish. Adding a past book as finished does not open it.
- Wraps are moved by tapping (left third back, the rest on) or swiping. Share is an icon beside close. Hidden buttons serve keyboards and screen readers.
- An earned badge can be shared as a picture (`drawBadge` in `lib/share-image.ts`).
- The "line of the month/year" is the newest line unless the reader picks another. The pick is not saved.
- A recap is written by AI from the reader's saved lines, notes and takeaway only, needs at least 3 lines, and can be edited or deleted. On the timeline, **Summarise** shows the saved recap or writes one at once, with no second button. One is kept per book (`book_id`), year or month (`period`).
- Counts and dates come from the database, never from the model.
- Deleting a book deletes its lines (database cascade), after a confirmation.

## Consequences
- There is no column for the date a book was paused, so paused books are listed without a date. Adding it needs a migration.
- A recap uses at most the newest 60 lines.
- The journey loads at most 1000 lines and 1000 reading days, so points and wraps undercount beyond that.
- Points and badges change if lines or books are deleted, and changing a rule changes past totals.
