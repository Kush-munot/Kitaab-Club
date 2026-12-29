# 0010: Book recommendations from themes

**Status:** Accepted, 29 December 2026

## Context

Readers want to know what to read next, from the lines they save. The owner asked for a recommendation service and not a model's own suggestions. Big Book API claims English books only and allows 50 requests a day. TasteDive refuses requests from scripts, and took a Hindi title for an Indonesian book. Open Library has no "similar books", needs no key, and did not know the owner's Hindi book by title. See the trial in [book recommendations](../book-recommendations.md).

## Decision

- Books are found by the **themes on the reader's lines** (the 5 most used), not by their book titles, so books in any language count.
- The **reader's browser** searches Open Library. It sends theme words and book IDs, never a line. No key, no server time, and no limit shared between readers.
- Prism reads **20 of the newest lines and 20 picked at random from the older ones** (of the newest 1,000), so older books still count. Themes are counted from all of them.
- `/api/recommend` asks **Sarvam Prism** to pick 3 of up to 20 books, then the saved line that goes with each. The app prints that line from its own data ([0005](0005-ai-never-rewrites-saved-text.md)).
- **Sarvam 105B** writes two sentences per book from the catalogue description only, labelled "Summary by AI". A book with no description gets none.
- It runs only on a tap, needs 3 saved lines, and nothing is stored. The result lasts while the app is open.
- The wait is filled with what is really happening: themes lighting up, covers arriving, and the reader's own lines. No made-up percentage.

## Consequences

- With more than 40 lines, two runs can suggest different books.
- A run takes some seconds. Books already on the shelf are left out by title only.
- Theme words are broad, so searches return novels and children's books too. Prism has to filter them.
- Open Library sees the reader's IP address, the themes searched and the books picked.
- Each run is 4 Prism requests and up to 3 chat calls, uncapped like other AI text calls ([0006](0006-limiting-sarvam-spend.md)).
