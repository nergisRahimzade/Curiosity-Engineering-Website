# Handoff: fix/activity-error-messages (Backend): activity errors no longer say "project"

**Branch:** `fix/activity-error-messages` (from `main` @ `595db2a`)
**Plan task:** none. This is a bug fix to W3D3-BE (activities API), found while testing `main` on Dec 13, 2026.
**Status:** Done

## What's done

The activities API used the projects API's error helpers, so its error replies talked about projects:

| Request | Before | After |
| --- | --- | --- |
| `GET /api/activities/abc`, bad id on `PATCH` | 400 "Invalid project details." | 400 "Invalid activity details." |
| `POST /api/activities`, `PATCH /api/activities/[id]` with a bad body (officer) | 400 "Invalid project details." | 400 "Invalid activity details." |
| Any activities route when the database fails | 500 "Unable to load or save projects." | 500 "Unable to load or save activities." |

Officers saw this text: when a 400 has no error for a field on the form, `useSaveForm` shows
`data.error` above the activity form.

- `src/lib/activities.js`: new `invalidActivity()`, `badActivityId()` and `activityFailure()`,
  the same pattern as `invalidEvent()` / `eventFailure()` in `event-api.js`.
- `src/app/api/activities/route.js` and `[id]/route.js`: pass `invalidActivity` to `readBody()`
  and use the new helpers. Status codes and the `errors` array are unchanged.

## Setup

None.

## Things the next person should know

- `readBody(request, schema, onInvalid)` defaults to the projects message. Any new API that reuses
  it should pass its own `onInvalid`.
- Not changed: `src/lib/record-photo.js` (the photo routes for projects **and** activities) still
  uses the projects `failure()` for 500s. `ImageUpload` shows its own text for 500s, so nobody sees it.

## Verification

- `npm run lint`: passes
- `npm run build`: passes
- Visitor checks with curl: `GET /api/activities/abc` and `/0` → 400 "Invalid activity details.";
  `GET /api/activities` with the Azure database unreachable → 500 "Unable to load or save activities.";
  `PATCH /api/activities/1` with no login → still 401.
- Officer bad-body path: checked by calling `readBody(…, invalidActivity)` directly with three bad
  bodies (all → 400 "Invalid activity details."). Not checked as a signed-in officer: the Azure dev
  database was unreachable (P1001) during testing.
