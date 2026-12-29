# 0005. AI picks and labels, never rewrites quotes

**Status:** Accepted

## Context
People save exact lines. A paraphrased or invented quote would break trust.

## Decision
- Tags are chosen from the fixed list in `lib/books.ts`; anything else the model says is dropped. Tagging happens once, at save, and a failure does not block the save.
- Ask sends the newest 150 lines (300 characters each) to Sarvam Prism (`lib/prism.ts`), which returns a probability per line and writes no text. Each line is scored with two wordings and averaged. Under 0.4 it is left out; 0.7 and up is labelled **Strong match**, the rest **Loose match**; at most 5 are shown. The thresholds come from trials on a few sample lines, not a measured set. The app shows the matching rows from the database word for word.
- Library search runs in the browser with no AI.
- The share image is drawn on a canvas from the saved text. A suggested caption is separate and editable, and can be copied. Copying falls back to `execCommand` because the clipboard API is missing on plain `http`.
- Ask is a chat: each question is answered on its own, and the thread is not saved. Its theme buttons come from the tags on the reader's own lines (up to 6) and match in the database with no model, so they cannot return an unrelated theme. Only typed or spoken questions go to the model. The last 3 questions are kept in the browser (`localStorage`).

- A spoken book takeaway is the reader's own words, not a quote, so Dictate (`lib/dictate.ts`) may tidy it: fillers go and a self-correction keeps the corrected version. It lands in the text box, where the reader can change it before saving. Do not use it for lines from a book.
- A line can be typed or spoken on Capture instead of photographed. Speech goes to Saaras in `transcribe` mode (`<Mic verbatim>`), never Dictate, so the words are not tidied. It lands in a text box for the reader to check before saving. Speaking can also add to the text read from a photo.
- Only the reader changes saved text: **Edit** on a line card changes the line, page and note. Tags are not chosen again, so editing makes no model call.
- **Word meaning** (`app/word-meaning.tsx`): the reader picks it from a card's menu, then taps a word. The whole line is sent with that word marked, so the meaning fits the context. The answer is written by the model, labelled as possibly wrong, and never saved. The same lookup is not repeated until a reload; the chosen language is kept in the browser.

## Consequences
- Never display model output as the user's saved text.
- Saved lines are untrusted input to prompts. Keep parsing model replies strictly.
- Translations and recaps are labelled as machine-written. A translation is shown, not saved, except a Sanskrit line's meaning, which the reader can edit before saving it as the note.
- Cover details are suggestions the reader confirms.
- Ask does not see lines older than the newest 150.
