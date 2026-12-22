# Handoff: W5D1-FE Frontend: officer members page

**Branch:** `W5D1-FE` (from `main` @ `b8c1e5b`)
**Plan task:** "Officer members page: list members, change roles, set project leads"
**Status:** Done. Since the W5D1 to W5D3 review the page runs on **real data**: see [`W5D1-D3-review-frontend.md`](W5D1-D3-review-frontend.md). The notes below about sample data describe the first version.

## What's done

- **`/officer/members`** lists members (name, email, club role), changes club roles, and sets leads per project.
- **Changing a club role asks first** in the shared `Modal`, because officer access opens every officer page.
- **Project roles save on change**, like attendance (W4D3-FE). A project can have several leads.
- **Officer home** has a Members row.
- The **officer check is real** (`requireOfficer()` in `src/lib/officer-members.js`). Only the people, projects and saves are fake.

## Backend work this needs

All the fake parts are in **`src/lib/sample-members.js`**; its top comment lists the swap steps.

| Part | Real version | Exists? |
|---|---|---|
| Member and project lists | Prisma reads in `getOfficerMembers()`, same shape | No |
| Change club role | Members and roles API, re-checking the database | No (W5D4-BE) |
| Set project lead | `PATCH /api/projects/[id]/members/[userId]` `{ projectRole }` | Yes (W3D2-BE), not called yet because sample ids could match real people |

## Questions for Nergis

- Is this data shape fine? `members: [{ id, name, email, role }]`, `projects: [{ id, title, people: [{ userId, projectRole }] }]`.
- Should the API refuse to demote the **last officer**? The plan doesn't say. The page assumes yes, with a `409`.
- Adding someone to a project isn't on this page, because the plan's row doesn't ask for it. `POST /api/projects/[id]/members` exists for it.

## Verification

- `npm run lint` and `npm run build`: pass.
- Production build against a throwaway local database (`npx prisma dev`), seeded with sample data. No Azure contacted.
- **Access:** a visitor is sent to `/login`, a member to `/`, an officer sees the page.
- **In the browser:** cancel and confirm in the dialog (focus returns to the dropdown on cancel), promote, demote, last-officer refusal, set and remove a lead, a project with nobody on it.
- **axe-core:** 0 violations. At 375px the page doesn't scroll sideways; the table scrolls inside its box.
- **Not checked:** real data, other browsers, real phones, a screen reader, 401/403/404 replies to a save.

## Next up

- **W5D2-FE:** officer notifications page.
- After **W5D4-BE:** connect this page and test it again.
