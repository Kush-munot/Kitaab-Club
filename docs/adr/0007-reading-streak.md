# 0007. Reading streak

**Status:** Accepted

## Context
The streak is meant to bring people back without feeling punishing.

## Decision
- A day counts when a line is saved or the user taps "I read today".
- `reading_days` holds one row per user per day, so repeats change nothing.
- Days are India time (`today()` in `lib/books.ts`).
- One missed day in any 7 is forgiven. Today not yet marked does not break the streak.
- The count is calculated from the rows by `streak()`; it is not stored.

## Consequences
- The streak counts days read, not forgiven days.
- Lines saved before this rule existed were not backfilled.
- The home page loads the newest 1000 days, so a longer streak would show as 1000.
- Users outside India see days change at Indian midnight.
