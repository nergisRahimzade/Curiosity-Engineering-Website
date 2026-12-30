# Handoff — Frontend 3: Add a member to a project

**Branch:** `frontend-3-add-project-member` (from `main` @ `b9933b2`)
**Plan task:** "Build the 'Add a member to a project' form" (Vercel and Supabase finish plan, Dec 24, 2026)
**Status:** Done

## What's done

- `src/components/officer/AddToProject.js` (new): the **Add someone to a project** section on
  `/officer/members`. Choose a **Project**, a **Person** and a **Project role** (Member or Lead), then
  **Add to project**.
  - It sends `POST /api/projects/[id]/members { userId }`, which already existed (W3D2-BE). That route
    always adds people as `member`, so for a lead the form then sends
    `PATCH /api/projects/[id]/members/[userId] { projectRole: "lead" }`. Both routes check on the server
    that the person asking is an officer.
  - **Person** lists only people who aren't on the chosen project yet, with their email so two people
    with the same name can be told apart. With nobody left, the hint says so.
  - **Already on this project:** if another officer added them meanwhile, the server answers `409`. The
    form says "<name> is already on <project>." and reloads the page's data (`router.refresh()`).
  - **Loading:** "Adding…" on the button, the dropdowns locked, and a ref that stops a double click
    from sending twice.
  - **Errors:** 401, 403, 404 and "no reply" each get their own message. If the person was added but
    making them a lead failed, the message says they're on the project as a member and where to change it.
  - **Success:** "Added <name> to <project> as a lead." with an **Assign them a task** link to
    `/officer/tasks?project=<id>`.
- `src/components/officer/MembersManager.js`: shows the new section between **Club members** and
  **Project leads**. The chosen project in **Project leads** moved up to `MembersManager`, so after an
  add, that table switches to the project and shows the new person without a reload. A role-change
  message now stays on its own project if the table switches.
- `src/app/officer/members/page.js`: the intro sentence mentions adding people to projects.
- `docs/officer-guide.md`: new **Add someone to a project** section; the "Adding a member to a project"
  row is gone from **Not ready yet**; two **Common problems** rows point to the new section.

## Setup

Nothing new: no packages, env variables, migrations or API changes.

## Decisions to check with the team

- **A lead takes two requests**, because the existing POST can't set a role (the plan says to use it as
  it is). If the team wants one request, `memberSchema` in `src/lib/project-management.js` could take
  an optional `projectRole`. That's a backend permission change, so it needs its own plan.
- **There's still no way to take someone off a project** (no DELETE route). Not in the plan.
- The officer guide was updated here rather than waiting for Frontend 10, so it doesn't stay wrong.

## Things the next person should know

- A person must register first: the list comes from accounts, not from email invitations.
- `Table`'s `id` prop names the table's caption, not the `<table>` itself.

## Verification

- `npm run lint`, `npm run build`: pass.
- Headless Chrome against the local dev server and the Supabase dev database, as the sample officer:
  - Submitting with no person: "Choose the person to add." and focus moves to **Person**.
  - Project 2 (which has Sample Lead and Sample Member): neither is offered.
  - Sample Member added to the empty Solar Phone Charger project as a **lead**: "Adding…", then the
    success text and link. **Project leads** switched to that project and showed "Led by Sample Member".
  - Stale page: Sample Lead was added to that project straight in the database, then through the form
    → "Sample Lead is already on Solar Phone Charger (sample)." and the list caught up.
  - Lead step failing (the PATCH replaced with a `500` in the page): the "added as a member, but
    couldn't be made a lead" message.
  - `/officer/tasks?project=4` then offered "Sample Member (lead)" and "Sample Lead" as assignees.
  - No console errors or exceptions.
  - Afterwards the three test memberships were removed; the dev database is as before.
- Not checked: phones, Safari or Firefox (Frontend 8).

## Next up

Frontend 4: the day-before reminder on the notifications page.
