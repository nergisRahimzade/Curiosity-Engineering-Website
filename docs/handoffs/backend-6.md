# Handoff — Backend 6: Security re-check

**Branch:** `backend-6-security-recheck` (from `main` @ `a40a54c`)
**Plan task:** "Re-check security on everything that changed" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done. Every check in the plan passes.

## Results (Dec 29, 2026)

| Check | Result |
| --- | --- |
| `check-roles.mjs` against a local production build (`npm run build`, `npm start`) | Pass: 88 of 88 rows, run twice |
| The `club-files` bucket is private | Pass: Public is off, and a file's Supabase address is refused without the key |
| The Data API is off (`ce-club-dev`) | Pass: the switch is off in the dashboard, and requests to `/rest/v1/` return no data |
| No secret in the browser's files | Pass: none in the local build (63 files) or in the preview scripts of six public pages (22 files). 0xjeji also searched by hand in the browser: no key and no Supabase address |
| Sixth wrong password in a row, on the preview | Pass: `401` five times, then `429` with a 15-minute wait |
| Login from another site, on the preview | Pass: `403`. Sign-up and logout too, also with `Origin: null`. A faked `X-Forwarded-Host` didn't get a login through |

Also checked on the preview: the session cookie is `Secure`, `HttpOnly` and `SameSite=lax`, the security headers are sent, and no Supabase key or `.env` file is in the Git history.

The preview was the one for #77, which has the same code as `main` @ `a40a54c`.

## What changed

Only comments, in `src/lib/login-limit.js`: they described Azure's IP header and now describe Vercel's. The code is the same.

## Things the next person should know

- **Login limits are approximate on Vercel.** Each running copy of the site counts on its own, so someone could sometimes get more than five tries.
- **Backend 7:** `ce-club-prod` wasn't checked here. Its Data API has to be off and its bucket private too.
- Let `check-roles.mjs` finish. If it's stopped halfway, the sample "Drone Mapping" project can stay public, and the next run then can't find it. Archive it again to fix that.
- After pulling, restart `npm run dev`. A running site can keep asking for files that were deleted.

## Verification

- `npm run lint`: passes
- `npm run build`: passed before the comment change. Vercel builds this branch on the PR
- **Not checked:** `ce-club-prod`, and the 50-tries-per-IP limit

## Next up

Backend 7: production. Repeat the bucket and Data API checks there.
