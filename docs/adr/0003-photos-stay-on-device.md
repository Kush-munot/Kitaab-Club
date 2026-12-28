# 0003. Highlights are detected in the browser

**Status:** Accepted

## Context
Only the marked lines matter, page photos are private and OCR is paid per page.

## Decision
- The photo is scaled to 1600 px on its longest side and stays in the browser. It is never stored.
- `lib/highlight.ts` finds marker colour on a 4 px grid. The user can paint, erase or clear with a finger; all write to the same mask.
- Automatic detection keeps only areas that are wider than tall with plain paper around them, so a tablecloth or fingers are not marked. Painted strokes are not filtered.
- OCR blocks tagged `image` are dropped: their text is the model's description of a picture.
- Only the highlighted crops are stitched into one JPEG and sent for OCR. **Exception:** scanning a book cover sends the whole cover photo, scaled down.
- Like a document scanner, `lib/page.ts` finds the page's four corners and flattens it in the browser before highlight detection. The crop is applied without asking (asking was an extra step on every photo) when the find covers 25% to 92% of the photo, with the corners moved 8% outward so words at the edge survive; otherwise the whole photo is used. **Fix crop** starts again from the whole photo, where the reader can drag the corners or keep all of it. No library is used. Page finding looks for the largest light area (a block counts when half of it is light, so print does not split the page), so it can miss on a pale or cluttered background and does not find a dark cover.
- A passage can span two pages: two reads joined as text, stored as one line.
- A sharpness check (`sharpness()` in `lib/read-image.ts`) warns about blurry photos but does not block.
- Import reads up to 10 photos that are already highlighted and skips the rest.
- Camera and gallery are separate inputs, because Android's picker for a plain image input offers no camera.

On a phone the photo and the crop view are kept to 62% of the screen height and 85% of its width, because touches on them paint or drag and would otherwise leave nowhere to swipe. Once the words are read, the page scrolls to them.

Saving a captured line goes straight to the library. In a photo import it moves to the next line, and goes to the library after the last one.

## Consequences
- No file storage is needed. Do not add uploading of whole photos without a new record.
- One photo is one OCR page and one daily scan, however many passages it holds. A cover scan counts too.
- Detection uses fixed colour thresholds. Test changes on real photos in poor light and on yellowed paper.
- Crops are padded to the right so the last letter is not cut, which can pick up a stray letter. The text is editable before saving.
- The owner's local `test-book-images/` folder is gitignored.
