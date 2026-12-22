# Handoff: W5D1-BE Backend: members and roles API, login rate limiting

**Branch:** `W5D1-BE` (from `main` @ `74aa70f`)
**Plan task:** "Members and roles API (promote, demote; re-check the database); login rate limiting"
**Status:** Done. Checked against a throwaway local database; not yet against Azure.

> **Task ID:** in `tasks.md` this row is **W5D4-BE**; W5D1-BE is "Set up the email service; write a
> `sendEmail` helper". Nergis chose the `W5D1-BE` name so it pairs with W5D1-FE (the members page).
> The email service is still to do.

## What's done

| Route | Who | Request | Reply |
| --- | --- | --- | --- |
| `GET /api/members` | Officers | | `200 { members, projects }` |
| `PATCH /api/members/[id]` | Officers | `{ role: "member" \| "officer" }` | `200 { member }` |
| `POST /api/auth/login` (changed) | Anyone | unchanged | new: `429` when rate-limited |

**Shapes** (the same as `sample-members.js`, so the page needs no mapping):

```
members:  [{ id, name, email, role }]                      // by name
projects: [{ id, title, people: [{ userId, projectRole }] }] // by title, archived left out
member:   { id, name, email, role }
```

**Errors (members):** `400 { error: "Invalid member details.", errors }` (bad id, bad role, extra
field, broken JSON), `401`, `403`, `404` "Member not found.", `409` "The club needs at least one
officer…", `500`.

**The rules:**
- **Officer checked against the database** on every request (`requireOfficer`), and again with
  `recheckOfficer` inside the save's transaction (architecture: role changes are sensitive).
- **Last officer can't be demoted** (`409`), and that includes an only officer demoting themselves
  (Nergis, Dec 21, 2026). The save locks every officer row (`SELECT … FOR UPDATE`) first, so
  two officers demoting each other at once can't both win.
- **Setting the role it already has** answers `200` and saves nothing.
- **Project leads are not here.** Use `PATCH /api/projects/[id]/members/[userId]`
  `{ projectRole: "lead" | "member" }` (W3D2-BE).
- A role change works at once: `requireUser` reads the role from the database, not the token.

**Login rate limiting** (`src/lib/login-limit.js`), counted before the password is checked:
- 5 attempts per email in 15 minutes, 50 per IP address in 15 minutes, then `429` with
  `Retry-After` (seconds) and "Too many login attempts. Try again in N minutes."
- A correct password clears that email's counter. The IP counter only gets that one attempt back.
- IP = the **last** `X-Forwarded-For` entry (the one Azure App Service adds), port removed.
  No header (local `npm run dev`) = email counter only.
- The login page already shows `data.error` for unknown statuses, so `429` needed no frontend change.

**Files:**
- `src/lib/members.js`: `clubRoleSchema`, `listMembersAndProjects()`, `changeClubRole()`, replies.
- `src/app/api/members/route.js`, `src/app/api/members/[id]/route.js`.
- `src/lib/login-limit.js`; `src/app/api/auth/login/route.js` (check, count, clear on success).
- `scripts/check-roles.mjs`: 4 rows added.

## Connecting the frontend (the steps in `sample-members.js`)

1. `getOfficerMembers()` (`officer-members.js`): after `requireOfficer()`, return
   `await listMembersAndProjects()` (server code, so call it directly, no fetch).
2. `saveClubRole`: `sendJson(\`/api/members/${userId}\`, "PATCH", { role })`. Handle `409` as now.
3. `saveProjectRole`: `sendJson(\`/api/projects/${projectId}/members/${userId}\`, "PATCH", { projectRole })`.
4. Delete `sample-members.js` and the "Sample data" notice.

## Setup

None: no new env vars, packages or migrations.

## Decisions to check with the team

- **Rate limits live in memory.** They reset on restart, and each App Service instance counts on
  its own. Fine for one small instance; scaling out needs a shared store (a table or Redis).
- **A locked email locks out its real owner too** for up to 15 minutes. That's the usual trade-off.
- **Limits (5 / 50 / 15 min) are guesses.** 50 per IP is high on purpose: a campus can share one IP.
- **Check the `X-Forwarded-For` format on the real App Service** in Week 6. If it differs, only the
  IP counter is affected; the email counter still works.
- Officers can see every member's email (architecture: "Officers see all").

## Things the next person should know

- `check-roles.mjs` has no row for the `409`: on a database with two officers that call would
  really demote one. It was tested in the scratch run below.
- Running `check-roles.mjs` many times in 15 minutes adds wrong-password tries for the sample
  member's email. Restart the server to reset the counters.

## Verification

- `npm run lint`: passes. `npm run build`: passes.
- **Throwaway local database** (`npx prisma dev --name w5d1-test`, `prisma migrate deploy`,
  `prisma db seed` with sample data and throwaway passwords), production build on port 3100.
  Removed afterwards.
- `node scripts/check-roles.mjs`: **all 74 rows match the plan**, the 4 new rows included.
- Scratch end-to-end run (not committed): **34/34**. Shapes and `no-store`; archived project left
  out; visitor `401`, member `403`; bad role, extra field, broken JSON, bad id `400`; missing `404`;
  only officer demoting self `409`; promote `200` and the old cookie works at once; two officers
  demoting each other in parallel → one `200`, one `403`, one officer left; demoted cookie `403`
  at once; 5 wrong tries then `429` (even with the right password), other emails fine; success
  clears the counter; 10 parallel tries → exactly 5 `401` + 5 `429`; 50 tries from one IP then
  `429`, a faked first `X-Forwarded-For` entry ignored, another IP fine.
- **Not checked:** Azure, more than one App Service instance, the frontend page on real data.

## Next up

- **W5D1-FE follow-up:** connect `/officer/members` (steps above).
- **Email service + `sendEmail`** (the plan's real W5D1-BE), then W5D2-BE reminders.
