# 0004. Sarvam calls go through our API routes

**Status:** Accepted

## Context
`SARVAM_API_KEY` is secret and every call costs credits.

## Decision
- The browser calls `/api/parse`, `/api/ai` and `/api/transcribe`; only these call Sarvam, after checking the user.
- OCR uses the Parse job API through `fetch` (`lib/sarvam.ts`). The browser polls `/api/parse/[jobId]`.
- Everything else uses the `sarvamai` SDK (`lib/sarvam-client.ts`): `sarvam-105b-conversations` for text, `sarvam-translate:v1` (formal) for translation, `bulbul:v3` for listening (English and Hindi only) and `saaras:v3` for voice input.
- Voice input needs `https` or `localhost`; the mic is hidden otherwise.
- The key is read from the environment (`.env.local` locally, Netlify settings when deployed).

## Consequences
- Never expose the key to the client or give it a `NEXT_PUBLIC_` name. Never print it.
- Keep `max_tokens` and input sizes small.
- OCR languages are `en-IN`, `hi-IN` and `sa-IN`. Adding one means updating both `app/api/parse/route.ts` and `lib/books.ts`, plus the capture dropdown.
- The Parse result shape is only partly documented, so `textOf()` collects every text block.
- `scripts/sarvam-chat.mjs` is a standalone check that the key works.
