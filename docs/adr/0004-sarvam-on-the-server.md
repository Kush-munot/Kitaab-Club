# 0004. Sarvam calls go through our API routes

**Status:** Accepted

## Context
`SARVAM_API_KEY` is secret and every call costs credits.

## Decision
- The browser calls `/api/parse`, `/api/ai` and `/api/transcribe`; only these call Sarvam, after checking the user.
- OCR uses the Parse job API through `fetch` (`lib/sarvam.ts`). The browser polls `/api/parse/[jobId]`.
- Everything else uses the `sarvamai` SDK (`lib/sarvam-client.ts`): `sarvam-105b-conversations` for text, `sarvam-translate:v1` (formal) for translation, `bulbul:v3` for listening (English and Hindi only) and `saaras:v3` for voice input. Ask scores lines with `sarvam-prism` over plain HTTP (`lib/prism.ts`). A spoken book takeaway goes to Dictate, also over plain HTTP (`lib/dictate.ts`, `codemix` mode), with the reader's book titles and authors as vocabulary; a spoken Ask question and a spoken line from a book stay on Saaras.
- Voice input needs `https` or `localhost`; the mic is hidden otherwise.
- The key is read from the environment (`.env.local` locally, Netlify settings when deployed).

## Consequences
- Never expose the key to the client or give it a `NEXT_PUBLIC_` name. Never print it.
- Keep `max_tokens` and input sizes small.
- OCR languages are `en-IN`, `hi-IN` and `sa-IN`. Adding one means updating both `app/api/parse/route.ts` and `lib/books.ts`, plus the capture dropdown.
- The Parse result shape is only partly documented, so `textOf()` collects every text block.
- `scripts/sarvam-chat.mjs` is a standalone check that the key works.

## Languages (26 Dec 2026)

- English and the 22 scheduled Indian languages, listed in `lib/language.ts`. The app is presented as multimodal (see, speak, listen, translate) for Indian languages.
- Parse is sent no `language`: it read Hindi, Tamil, Bengali, Telugu, Urdu and English test images correctly without one. Its docs do name the parameter, so send it again if reads start failing for a script.
- A line's language is detected from its script (`detectLanguage`), keeping the book's language when the script matches. Languages that share a script are a guess the reader can change on the book.
- Listen shows only for the 11 languages Bulbul has a voice for.
