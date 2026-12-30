# Handoff — Backend 5: publish and archive projects

**Branch:** `backend-5-publish-archive` (from `main` @ `ea5f161`)
**Plan task:** "Build the API for publishing and archiving projects" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done

## What's done

`PATCH /api/projects/[id]` now also takes two true/false fields, **from officers only**:

| Send | Effect |
| --- | --- |
| `{ "isPublic": true }` / `{ "isPublic": false }` | Publish / unpublish |
| `{ "archived": true }` / `{ "archived": false }` | Archive / bring back |

- They can be sent alone or with the other project fields.
- Reply: `200 { project }`, now with `isPublic` and `archived` in it, for the officer's form.
- A lead who sends either one gets `403` "Only officers can publish or archive a project." Their
  other edits work as before.
- An archived project still answers `404` to every edit, unless the request also sets `archived`.
- The officer role is read again inside the transaction, like the other sensitive writes.

New: `GET /api/projects?archived=1` (officers only) → `200 { projects }`, archived ones only.
Every other page and route hides archived projects, so without this an officer couldn't find one
to bring back. The plain `GET /api/projects` is unchanged.

New projects still start private: `POST /api/projects` refuses both fields with `400`.

## Setup

None: no new env vars, packages or migrations.

## Decisions to check with the team

1. **Archiving doesn't unpublish.** A published project that's archived and later brought back is
   public again right away. To bring it back hidden, send `{ "archived": false, "isPublic": false }`.
2. **`GET /api/projects?archived=1` goes beyond the plan**, which only says "add a way to
   un-archive".

## Things the next person should know

- **Frontend 6:** the buttons send the bodies in the table above. The plan lists Publish, Unpublish
  and Archive; a "bring back" button also needs a list, from `?archived=1`.
- `docs/officer-guide.md` still says officers can't publish. That's Frontend 10, once the buttons exist.

## Verification

- `npm run lint`, `npm run build`: pass (Google Fonts stubbed in an offline sandbox, not committed)
- `node scripts/check-roles.mjs`: 88/88 match (81 before, 7 new), on a throwaway local PostgreSQL.
  The new round trip changes the archived sample project and puts it back.
- By hand: create → visitor `404` → publish → on `/projects` and in the API → archive → `404`. A
  visitor's reply never holds the two flags.
- **Not checked:** the shared Supabase database, or a browser (there are no buttons yet).

## Next up

Backend 6 (security re-check). Re-run `node scripts/check-roles.mjs` there.
