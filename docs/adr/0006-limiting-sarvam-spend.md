# 0006. Limiting Sarvam spend

**Status:** Accepted for photo reads. Open for text calls.

## Context
Signup credit is small and accounts are free to create.

## Decision
`claim_scan()` in the database allows 10 photo reads per user and 50 in total per day (India time). `/api/parse` calls it before contacting Sarvam.

## Consequences
- Change the numbers with a new migration that replaces `claim_scan()`. Do not edit applied migrations.
- The `scans` table has no policies on purpose; only the function writes to it.
- **Gap:** `/api/ai` (tags, Ask, captions, translation, speech, recaps) and `/api/transcribe` have no daily cap. Add one before the app is shared widely.
