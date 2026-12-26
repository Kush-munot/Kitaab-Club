# 0006. Limiting Sarvam spend

**Status:** Accepted for photo reads. Limits for text and voice calls are deferred.

## Context
Signup credit is small and accounts are free to create.

## Decision
`claim_scan()` in the database allows 10 photo reads per user and 50 in total per day (India time). `/api/parse` calls it before contacting Sarvam.

## Consequences
- Change the numbers with a new migration that replaces `claim_scan()`. Do not edit applied migrations.
- The `scans` table has no policies on purpose; only the function writes to it.
- **Deferred (owner, 26 Dec 2026):** `/api/ai` (tags, Ask, captions, translation, speech, recaps) and `/api/transcribe` have no daily cap. Limits and similar checks come last, once the whole product is ready. Do not add them before the owner asks.
- The app is a hackathon project for now. If it gains good users, the plan is to make it paid and get its own domain.
