# Handoff — W5D5-BE Backend: Security review

**Branch:** `W5D5-BE` (from `main` @ `5d8eca3`)
**Plan task:** "Security review: every route checks the role on the server and validates with Zod"
**Status:** Done. Checked against a local PostgreSQL; nothing here needs Azure.

## Result in one line

Every one of the 36 route files checks the role on the server, and every JSON body goes
through a strict Zod schema. The review found 5 smaller gaps, all fixed here. One of them came
up while testing the fixes (see 5).

## How it was reviewed

1. Read every file in `src/app/api/` and the helpers they use (`permissions.js`, the
   `*-validation.js` files, `record-photo.js`, `photo-upload.js`, `login-limit.js`, the cron route).
2. For each method, checked: which permission helper runs first, whether the body, query and URL
   ids are validated before the database is touched, and whether sensitive writes re-check the
   role inside their transaction (`recheckOfficer`).
3. Ran `node scripts/check-roles.mjs`: now **80 checks** (77 the team had, plus 3 new), all
   matching the plan for visitor, member, lead and officer.

## Route by route

| Area | Routes | Who (checked on the server) | Validation |
| --- | --- | --- | --- |
| Auth | `register`, `login`, `logout`, `me` | Anyone / anyone / anyone / logged in | Zod (now strict); login and register rate-limited; same-site check |
| Projects | `projects`, `[id]`, `[id]/overview`, `[id]/members`, `[id]/members/[userId]`, `[id]/image` | Public reads hide private/archived; edit: officer or lead; members: officer | Strict Zod; photo bytes checked |
| Activities | `activities`, `[id]`, `[id]/image` | Public reads; writes: officer | Strict Zod; photo bytes checked |
| Events | `events`, `[id]`, `[id]/notes`, `[id]/notes/[noteId]`, `[id]/attendance`, `[id]/attendance/[userId]`, `[id]/reminders` | Public reads; everything else: officer | Strict Zod bodies; query schema |
| Tasks | `tasks`, `[id]`, `me/tasks` | People on the project read; officers create/assign/delete; the assignee sets only the status | Strict Zod; role re-checked in the transaction |
| RSVP | `rsvp`, `[formId]`, `[formId]/response`, `[formId]/responses`, `me/rsvps` | Logged in reads and answers; officers build forms and read all answers | Strict Zod; answers checked against the form's own questions |
| Money | `expenses`, `[id]`, `[id]/receipt`, `budget`, `budget/[term]` | Officer only | Strict Zod; receipt bytes checked; role re-checked |
| Members | `members`, `members/[id]` | Officer only | Strict Zod; re-checks the database; can't remove the last officer |
| Reminders job | `cron/reminders` | `CRON_SECRET` header only (constant-time compare) | No body |

## What was fixed

1. **Register and login schemas weren't strict.** An extra field (like `"role": "officer"`) was
   dropped silently instead of rejected. Now `400`, like every other body schema. The forms send
   exactly the schema's fields, so nothing in the frontend changes. (`src/lib/validation.js`)
2. **Registration had no rate limit.** One computer could create accounts in bulk. Now 30
   sign-ups per IP address per 15 minutes, then `429` with `Retry-After`, using the same in-memory
   counters as login. (`src/lib/login-limit.js`, `src/app/api/auth/register/route.js`)
3. **Registration had no same-site check**, unlike login and logout. Another site could post the
   sign-up form for a visitor. Now `403`, using the same `isSameOrigin` check.
4. **Photos didn't send `Content-Security-Policy: sandbox`**, unlike receipts. A photo opened on
   its own now can't run scripts either. (`src/lib/record-photo.js`)
5. **No security headers on pages.** Added to every response in `next.config.mjs`:
   `X-Frame-Options: DENY` (no other site can frame ours, which stops clickjacking),
   `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a
   `Permissions-Policy` that turns off camera, microphone and location.
   **Found while testing:** a `Content-Security-Policy` set in `next.config.mjs` *replaces* the
   one a route sends, so it would have removed the receipts' `sandbox`. That's why there's no
   site-wide CSP: tested with a throwaway route, then removed.

## Decisions to check with the team

1. **URL ids aren't checked with Zod**, but with `parseProjectId()`: a regex for 1 to 2147483647.
   It does the same job, and every route uses it before the database. Swapping 30 routes to Zod
   only for the name seemed riskier than useful. Fine to leave?
2. **No site-wide Content-Security-Policy yet.** A real one needs nonces for Next.js's inline
   scripts, which touches the frontend. Worth doing after launch?
3. **The sign-up limit (30 per IP per 15 minutes)** is a guess for a campus sign-up table on
   shared Wi-Fi. Like the login limit, it lives in memory, so it resets on restart and each App
   Service instance counts on its own.
4. **`next.config.mjs` is shared with the frontend.** The headers don't change how any page looks
   or works, but frontend should know they're there (for example, the site can't be put in an
   iframe anymore).

## Things noticed but left alone (not bugs)

- Writes from other sites are already blocked by the session cookie's `SameSite=Lax`; login,
  logout and now register also check the `Origin` header.
- `POST /api/auth/register` answering `409` for an email that's taken lets someone check whether
  an email has an account. That's normal for sign-up forms; the rate limit slows it down.
- The login IP counter uses the **last** `X-Forwarded-For` entry, which Azure adds and a browser
  can't fake. Correct as is.

## Setup

None: no new env vars, packages or migrations.

## Verification

- `npm run lint`: passes.
- `npm run build`: passes (in a sandbox without internet, Google Fonts was stubbed for the build only;
  nothing about that is committed).
- `node scripts/check-roles.mjs`: 80/80 checks match, on a fresh local database with both migrations
  and the seed.
- By hand: register with `role` → `400`; register from another `Origin` → `403`; normal register →
  `201`; login with an extra field → `400`; 31 sign-ups from one IP → 30 × `201` then `429`, and a
  different IP still `201`; headers present on a page and an API response; a route's own
  `Content-Security-Policy: sandbox` survives the new headers.

## Next up

W6D1-BE (production Azure resources), which waits on the club's funding decision. Re-run
`node scripts/check-roles.mjs` against the live site's database copy after the first deploy (W6D4-BE).
