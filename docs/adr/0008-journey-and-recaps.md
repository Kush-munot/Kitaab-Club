# 0008. Journey, badges and recaps

**Status:** Accepted

## Context
The timeline should build itself from normal use.

## Decision
- The timeline is computed in the browser from `books`, `lines` and `reading_days`. Nothing extra is logged.
- Badges (First Line, 7-Day Streak, Finisher) are computed, not stored.
- A recap is written by AI from the reader's saved lines, notes and takeaway only, needs at least 3 lines, and can be edited or deleted. One is kept per book (`book_id`), year or month (`period`).
- Counts and dates come from the database, never from the model.
- Deleting a book deletes its lines (database cascade), after a confirmation.

## Consequences
- There is no column for the date a book was paused, so paused books are listed without a date. Adding it needs a migration.
- A recap uses at most the newest 60 lines.
- The journey loads at most 1000 lines and 1000 reading days.
