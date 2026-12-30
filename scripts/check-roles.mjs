// W3D5-BE: checks every API route as a visitor, a member, a project lead and an officer,
// and prints a table of what each role got back compared to what the plan allows.
// W5D5-BE (security review): adds a role field at sign-up and two task-permission checks.
//
// It's a script, not a test suite (the team hasn't picked a test runner yet). Run it
// against your LOCAL dev server and dev database, after seeding the sample data:
//
//   npx prisma db seed            # with SEED_SAMPLE_DATA=true and SEED_SAMPLE_PASSWORD set
//   npm run dev                   # in one terminal
//   node scripts/check-roles.mjs  # in another
//
// It logs in with the officer and sample accounts from .env. It saves two things and
// undoes both: a temporary event, and (Backend 5) publishing the archived sample project
// for a moment. Other writes send an empty body, so they stop at validation. It refuses
// to run against anything but localhost.

import "dotenv/config";

const BASE = (process.env.CHECK_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const host = new URL(BASE).hostname;
if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) {
  console.error(`Refusing to run against ${host}: this script logs in and changes data, so it only runs on localhost.`);
  process.exit(1);
}

// --- Logging in ---------------------------------------------------------------

const ROLES = ["visitor", "member", "lead", "officer"];
const accounts = {
  member: { email: "sample.member@example.com", password: process.env.SEED_SAMPLE_PASSWORD },
  lead: { email: "sample.lead@example.com", password: process.env.SEED_SAMPLE_PASSWORD },
  officer: { email: process.env.SEED_OFFICER_EMAIL, password: process.env.SEED_OFFICER_PASSWORD },
};

// Logs in and returns the session cookie ("name=value"), so later requests are made as that person.
async function login(role) {
  const { email, password } = accounts[role];
  if (!email || !password) {
    throw new Error(`Missing login for ${role}: set SEED_OFFICER_EMAIL/SEED_OFFICER_PASSWORD and SEED_SAMPLE_PASSWORD in .env.`);
  }
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).find(Boolean);
  if (res.status !== 200 || !cookie) {
    throw new Error(`Login as ${role} (${email}) failed with ${res.status}. Did you seed the sample accounts?`);
  }
  return cookie;
}

// One request as one role. Returns { status, body }.
async function call(cookie, method, path, body) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual",
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* not JSON, e.g. an image */ }
  return { status: res.status, body: json };
}

// --- The checks -----------------------------------------------------------------

// Each check lists the status every role should get, in ROLES order:
// [visitor, member, lead, officer]. A body of {} on a write is on purpose: a 400 then
// proves the role got past the permission check without saving anything.
function checks(ids) {
  const { publicProject, ledProject, privateProject, missingProject, activity, event, projectMeeting, competition, rsvpForm, rsvpEvent, memberUser, task, archivedProject } = ids;
  const newEvent = {
    title: "Route check event (temporary)", type: "general_meeting",
    startsAt: "2027-06-01T18:00:00-07:00", endsAt: "2027-06-01T19:00:00-07:00",
  };
  return [
    // Auth
    { name: "Register with an empty body", method: "POST", path: "/api/auth/register", body: {}, expect: [400, 400, 400, 400] },
    { name: "Login with a wrong password", method: "POST", path: "/api/auth/login", body: { email: accounts.member.email, password: "wrong-password-123" }, expect: [401, 401, 401, 401] },
    // W5D5-BE: nobody can sign themselves up as an officer; the extra field is a 400 (nothing is saved).
    { name: "Register with a role field", method: "POST", path: "/api/auth/register", body: { name: "Check", email: "role-check@example.com", password: "role-check-password", role: "officer" }, expect: [400, 400, 400, 400] },
    { name: "Who am I", method: "GET", path: "/api/auth/me", expect: [401, 200, 200, 200] },
    { name: "My projects (dashboard)", method: "GET", path: "/api/me/projects", expect: [401, 200, 200, 200] },

    // Projects
    { name: "List public projects", method: "GET", path: "/api/projects", expect: [200, 200, 200, 200] },
    { name: "Get a public project", method: "GET", path: `/api/projects/${publicProject}`, expect: [200, 200, 200, 200] },
    { name: "Get a private project", method: "GET", path: `/api/projects/${privateProject}`, expect: [404, 404, 404, 404] },
    { name: "Get a project that doesn't exist", method: "GET", path: `/api/projects/${missingProject}`, expect: [404, 404, 404, 404] },
    { name: "Create a project (empty body)", method: "POST", path: "/api/projects", body: {}, expect: [401, 403, 403, 400] },
    { name: "Edit the lead's project (empty body)", method: "PATCH", path: `/api/projects/${ledProject}`, body: {}, expect: [401, 403, 400, 400] },
    { name: "Edit a project the lead doesn't lead", method: "PATCH", path: `/api/projects/${publicProject}`, body: {}, expect: [401, 403, 403, 400] },
    // Backend 5: only officers publish, archive and see archived projects. The officer isn't
    // called in the first two (it would really change the project); the round trip covers that.
    { name: "Publish the lead's project", method: "PATCH", path: `/api/projects/${ledProject}`, body: { isPublic: true }, expect: [401, 403, 403, null] },
    { name: "Archive the lead's project", method: "PATCH", path: `/api/projects/${ledProject}`, body: { archived: true }, expect: [401, 403, 403, null] },
    { name: "Un-archive a project", method: "PATCH", path: `/api/projects/${archivedProject}`, body: { archived: false }, expect: [401, 403, 403, null] },
    { name: "Edit an archived project", method: "PATCH", path: `/api/projects/${archivedProject}`, body: { status: "active" }, expect: [401, 403, 403, 404] },
    { name: "Publish with a bad value", method: "PATCH", path: `/api/projects/${ledProject}`, body: { isPublic: "yes" }, expect: [401, 403, 400, 400] },
    { name: "List archived projects", method: "GET", path: "/api/projects?archived=1", expect: [401, 403, 403, 200] },
    { name: "Un-archive, unpublish, publish, archive", roundTrip: (cookies) => projectRoundTrip(cookies, archivedProject), expect: [null, null, null, "ok"] },
    { name: "Read the lead's private overview", method: "GET", path: `/api/projects/${ledProject}/overview`, expect: [401, 403, 200, 200] },
    { name: "Save the lead's overview (empty body)", method: "PATCH", path: `/api/projects/${ledProject}/overview`, body: {}, expect: [401, 403, 400, 400] },
    { name: "List project members", method: "GET", path: `/api/projects/${ledProject}/members`, expect: [401, 403, 403, 200] },
    { name: "Add a project member (empty body)", method: "POST", path: `/api/projects/${ledProject}/members`, body: {}, expect: [401, 403, 403, 400] },
    { name: "Change a project role (empty body)", method: "PATCH", path: `/api/projects/${ledProject}/members/1`, body: {}, expect: [401, 403, 403, 400] },
    { name: "Upload a project photo (no file)", method: "POST", path: `/api/projects/${ledProject}/image`, expect: [401, 403, 400, 400] },
    { name: "Private project's photo", method: "GET", path: `/api/projects/${privateProject}/image`, expect: [401, 403, 403, 404] },

    // Activities
    { name: "List activities", method: "GET", path: "/api/activities", expect: [200, 200, 200, 200] },
    { name: "Get an activity", method: "GET", path: `/api/activities/${activity}`, expect: [200, 200, 200, 200] },
    { name: "Create an activity (empty body)", method: "POST", path: "/api/activities", body: {}, expect: [401, 403, 403, 400] },
    { name: "Edit an activity (empty body)", method: "PATCH", path: `/api/activities/${activity}`, body: {}, expect: [401, 403, 403, 400] },
    { name: "Upload an activity photo (no file)", method: "POST", path: `/api/activities/${activity}/image`, expect: [401, 403, 403, 400] },

    // Events (W3D4-BE)
    { name: "List events", method: "GET", path: "/api/events", expect: [200, 200, 200, 200] },
    { name: "List events in January 2027", method: "GET", path: "/api/events?from=2027-01-01T00:00:00-08:00&to=2027-02-01T00:00:00-08:00", expect: [200, 200, 200, 200] },
    { name: "Get an event", method: "GET", path: `/api/events/${event}`, expect: [200, 200, 200, 200] },
    { name: "Create an event (empty body)", method: "POST", path: "/api/events", body: {}, expect: [401, 403, 403, 400] },
    { name: "Edit an event (empty body)", method: "PATCH", path: `/api/events/${event}`, body: {}, expect: [401, 403, 403, 400] },
    { name: "Delete a missing event", method: "DELETE", path: "/api/events/2147483647", expect: [401, 403, 403, 404] },
    // Officer-only round trip: create, edit and delete one real event, so nothing is left behind.
    { name: "Create, edit and delete an event", roundTrip: (cookies) => eventRoundTrip(cookies, newEvent), expect: [null, null, null, "ok"] },

    // Tasks (W4D1-BE): officers and people on the project see its tasks; only officers
    // create, assign and delete; the assignee changes only the status of their own task.
    { name: "List the lead's project tasks", method: "GET", path: `/api/tasks?projectId=${ledProject}`, expect: [401, 200, 200, 200] },
    { name: "List tasks of a project the lead isn't on", method: "GET", path: `/api/tasks?projectId=${publicProject}`, expect: [401, 403, 403, 200] },
    { name: "Create a task (empty body)", method: "POST", path: "/api/tasks", body: {}, expect: [401, 403, 403, 400] },
    { name: "Set a missing task's status", method: "PATCH", path: "/api/tasks/2147483647", body: { status: "done" }, expect: [401, 404, 404, 404] },
    // W5D5-BE: the seeded task is on the website project, assigned to the officer. The member
    // is on that project but isn't the assignee; the lead isn't on it, so it's hidden (404).
    // The officer isn't called: for them this would really change the task.
    { name: "Set the status of someone else's task", method: "PATCH", path: `/api/tasks/${task}`, body: { status: "done" }, expect: [401, 403, 404, null] },
    // Only officers change details. For the officer, an assignee who doesn't exist stops at 400.
    { name: "Reassign a task (not an officer)", method: "PATCH", path: `/api/tasks/${task}`, body: { assigneeId: 2147483647 }, expect: [401, 403, 403, 400] },
    { name: "Delete a missing task", method: "DELETE", path: "/api/tasks/2147483647", expect: [401, 403, 403, 404] },
    { name: "My tasks (dashboard)", method: "GET", path: "/api/me/tasks", expect: [401, 200, 200, 200] },

    // Meeting notes and attendance (W4D2-BE): officers only. Notes only on project
    // meetings; attendance on general and project meetings. No write here saves anything.
    { name: "List a project meeting's notes", method: "GET", path: `/api/events/${projectMeeting}/notes`, expect: [401, 403, 403, 200] },
    { name: "Add a note (empty body)", method: "POST", path: `/api/events/${projectMeeting}/notes`, body: {}, expect: [401, 403, 403, 400] },
    { name: "Add a note to a general meeting", method: "POST", path: `/api/events/${event}/notes`, body: { content: "Check" }, expect: [401, 403, 403, 400] },
    { name: "Edit a missing note", method: "PATCH", path: `/api/events/${projectMeeting}/notes/2147483647`, body: { content: "Check" }, expect: [401, 403, 403, 404] },
    { name: "Delete a missing note", method: "DELETE", path: `/api/events/${projectMeeting}/notes/2147483647`, expect: [401, 403, 403, 404] },
    { name: "List a meeting's attendance", method: "GET", path: `/api/events/${event}/attendance`, expect: [401, 403, 403, 200] },
    { name: "Mark attendance (empty body)", method: "PUT", path: `/api/events/${event}/attendance/1`, body: {}, expect: [401, 403, 403, 400] },
    { name: "Mark attendance at a competition", method: "PUT", path: `/api/events/${competition}/attendance/1`, body: { status: "present" }, expect: [401, 403, 403, 400] },
    { name: "Mark a missing user present", method: "PUT", path: `/api/events/${event}/attendance/2147483647`, body: { status: "present" }, expect: [401, 403, 403, 404] },
    { name: "Remove a missing attendance mark", method: "DELETE", path: `/api/events/${event}/attendance/2147483647`, expect: [401, 403, 403, 404] },

    // Expenses and budget (W4D3-BE): officers only. Nothing here saves anything.
    { name: "List this term's expenses", method: "GET", path: "/api/expenses", expect: [401, 403, 403, 200] },
    { name: "List expenses for a badly written term", method: "GET", path: "/api/expenses?term=fall", expect: [401, 403, 403, 400] },
    { name: "Log an expense (empty body)", method: "POST", path: "/api/expenses", body: {}, expect: [401, 403, 403, 400] },
    { name: "Edit a missing expense", method: "PATCH", path: "/api/expenses/2147483647", body: { category: "Check" }, expect: [401, 403, 403, 404] },
    { name: "Open a missing expense's receipt", method: "GET", path: "/api/expenses/2147483647/receipt", expect: [401, 403, 403, 404] },
    { name: "Upload a receipt to a missing expense", method: "POST", path: "/api/expenses/2147483647/receipt", expect: [401, 403, 403, 404] },
    { name: "Budget for every term", method: "GET", path: "/api/budget", expect: [401, 403, 403, 200] },
    { name: "One term's budget and spending", method: "GET", path: "/api/budget/2026-fall", expect: [401, 403, 403, 200] },
    { name: "Set a budget (empty body)", method: "PUT", path: "/api/budget/2026-fall", body: {}, expect: [401, 403, 403, 400] },
    { name: "Set a budget for a badly written term", method: "PUT", path: "/api/budget/fall", body: { totalCents: 100 }, expect: [401, 403, 403, 400] },

    // RSVP forms (W4D4-BE): anyone logged in reads a form; officers list, create, edit
    // and delete. Nothing here saves anything.
    { name: "List RSVP forms", method: "GET", path: "/api/rsvp", expect: [401, 403, 403, 200] },
    { name: "Read an RSVP form", method: "GET", path: `/api/rsvp/${rsvpForm}`, expect: [401, 200, 200, 200] },
    { name: "Read a missing RSVP form", method: "GET", path: "/api/rsvp/2147483647", expect: [401, 404, 404, 404] },
    { name: "Create an RSVP form (empty body)", method: "POST", path: "/api/rsvp", body: {}, expect: [401, 403, 403, 400] },
    { name: "Create a second form for the same event", method: "POST", path: "/api/rsvp", body: { eventId: rsvpEvent, title: "Check", questions: [{ label: "Going?", type: "choice", options: ["Yes", "No"] }] }, expect: [401, 403, 403, 409] },
    { name: "Edit a missing RSVP form", method: "PATCH", path: "/api/rsvp/2147483647", body: { title: "Check" }, expect: [401, 403, 403, 404] },
    { name: "Delete a missing RSVP form", method: "DELETE", path: "/api/rsvp/2147483647", expect: [401, 403, 403, 404] },

    // RSVP responses (W4D5-BE): anyone logged in reads and saves their own answer;
    // only officers read everyone's. The seeded form closed on Dec 1, 2026, so the
    // valid answer below stops at 409 and nothing is saved.
    { name: "My RSVP answer", method: "GET", path: `/api/rsvp/${rsvpForm}/response`, expect: [401, 200, 200, 200] },
    { name: "My answer to a missing form", method: "GET", path: "/api/rsvp/2147483647/response", expect: [401, 404, 404, 404] },
    { name: "Answer an RSVP form (empty body)", method: "PUT", path: `/api/rsvp/${rsvpForm}/response`, body: {}, expect: [401, 400, 400, 400] },
    { name: "Answer a closed RSVP form", method: "PUT", path: `/api/rsvp/${rsvpForm}/response`, body: { answers: ["Going", null] }, expect: [401, 409, 409, 409] },
    { name: "Answer a missing RSVP form", method: "PUT", path: "/api/rsvp/2147483647/response", body: { answers: [] }, expect: [401, 404, 404, 404] },
    { name: "List a form's responses", method: "GET", path: `/api/rsvp/${rsvpForm}/responses`, expect: [401, 403, 403, 200] },
    { name: "Responses to a missing form", method: "GET", path: "/api/rsvp/2147483647/responses", expect: [401, 403, 403, 404] },
    { name: "My upcoming RSVPs (dashboard)", method: "GET", path: "/api/me/rsvps", expect: [401, 200, 200, 200] },

    // Members and roles (W5D1-BE): officers only. Setting the sample member to
    // "member" changes nothing, so nothing is saved. The last-officer 409 isn't
    // checked here: on a database with two officers that call would demote one.
    { name: "List members and project people", method: "GET", path: "/api/members", expect: [401, 403, 403, 200] },
    { name: "Change a club role (empty body)", method: "PATCH", path: `/api/members/${memberUser}`, body: {}, expect: [401, 403, 403, 400] },
    { name: "Set a member to member (no change)", method: "PATCH", path: `/api/members/${memberUser}`, body: { role: "member" }, expect: [401, 403, 403, 200] },
    { name: "Change a missing member's role", method: "PATCH", path: "/api/members/2147483647", body: { role: "member" }, expect: [401, 403, 403, 404] },

    // Reminders (W5D1-BE-email): officers send one by hand; the cron route takes
    // only the CRON_SECRET header, never a login. Neither call sends anything.
    { name: "Send a reminder for a missing event", method: "POST", path: "/api/events/2147483647/reminders", expect: [401, 403, 403, 404] },
    { name: "Run reminders without the secret", method: "POST", path: "/api/cron/reminders", expect: [401, 401, 401, 401] },
    // Backend 4: Vercel Cron calls it with GET, so GET needs the secret too.
    { name: "Run reminders without the secret (GET)", method: "GET", path: "/api/cron/reminders", expect: [401, 401, 401, 401] },
  ];
}

// Finds the ids the checks need from the seeded sample data, through the API itself.
async function findIds(cookies) {
  const titled = (rows, text) => rows.find((row) => row.title === `${text} (sample)`)?.id;
  const projects = (await call(null, "GET", "/api/projects")).body?.projects ?? [];
  const mine = (await call(cookies.lead, "GET", "/api/me/projects")).body?.projects ?? [];
  const memberOf = (await call(cookies.member, "GET", "/api/me/projects")).body?.projects ?? [];
  const activities = (await call(null, "GET", "/api/activities")).body?.activities ?? [];
  const events = (await call(null, "GET", "/api/events")).body?.events ?? [];
  const ids = {
    publicProject: titled(projects, "Line-Following Robot"),
    ledProject: mine.find((p) => p.projectRole === "lead")?.id,
    // The member is on the private website project, so it shows on their dashboard.
    privateProject: titled(memberOf, "Club Website"),
    activity: titled(activities, "Soldering Workshop"),
    event: titled(events, "Spring Kickoff Meeting"),
    // W4D2-BE: any upcoming project meeting and competition will do.
    projectMeeting: events.find((e) => e.type === "project_meeting")?.id,
    competition: events.find((e) => e.type === "competition")?.id,
  };
  // W4D4-BE: the seeded RSVP form (officers list forms; the seed makes one).
  const form = (await call(cookies.officer, "GET", "/api/rsvp")).body?.forms?.[0];
  ids.rsvpForm = form?.id;
  ids.rsvpEvent = form?.eventId;
  // W5D5-BE: the seeded task on the website project (officers see every project's tasks).
  const tasks = (await call(cookies.officer, "GET", `/api/tasks?projectId=${ids.privateProject}`)).body?.tasks ?? [];
  ids.task = titled(tasks, "Write the setup guide");
  // W5D1-BE: the sample member's own account id.
  ids.memberUser = (await call(cookies.member, "GET", "/api/auth/me")).body?.user?.id;
  // Backend 5: only officers can look up the archived sample project.
  const archived = (await call(cookies.officer, "GET", "/api/projects?archived=1")).body?.projects ?? [];
  ids.archivedProject = titled(archived, "Drone Mapping");
  // The largest id an Int can hold: no real project has it.
  ids.missingProject = 2147483647;
  const missing = Object.entries(ids).filter(([, id]) => !id).map(([key]) => key);
  if (missing.length) throw new Error(`Couldn't find seeded data for: ${missing.join(", ")}. Run the seed with SEED_SAMPLE_DATA=true first.`);
  return ids;
}

// Create → edit → delete as the officer, and check the other roles can't touch the new event.
async function eventRoundTrip(cookies, data) {
  const created = await call(cookies.officer, "POST", "/api/events", data);
  if (created.status !== 201) return `create gave ${created.status}`;
  const id = created.body.event.id;
  try {
    for (const role of ["visitor", "member", "lead"]) {
      const res = await call(cookies[role], "DELETE", `/api/events/${id}`);
      if (res.status !== (role === "visitor" ? 401 : 403)) return `${role} delete gave ${res.status}`;
    }
    const edited = await call(cookies.officer, "PATCH", `/api/events/${id}`, { location: "Room 204" });
    if (edited.status !== 200 || edited.body.event.location !== "Room 204") return `edit gave ${edited.status}`;
    return "ok";
  } finally {
    // Always clean up, even if a step above failed.
    const deleted = await call(cookies.officer, "DELETE", `/api/events/${id}`);
    if (deleted.status !== 204) console.error(`Couldn't delete the temporary event ${id} (status ${deleted.status}). Delete it by hand.`);
  }
}

// Backend 5: as the officer, bring the archived sample project back, hide it, publish it,
// and check what a visitor sees at each step. It always ends published and archived again,
// which is how the seed makes it.
async function projectRoundTrip(cookies, id) {
  const path = `/api/projects/${id}`;
  const steps = [
    [{ archived: false, isPublic: false }, 404],
    [{ isPublic: true }, 200],
    [{ isPublic: false }, 404],
    [{ isPublic: true }, 200],
    [{ archived: true }, 404],
  ];
  try {
    for (const [change, visitorSees] of steps) {
      const saved = await call(cookies.officer, "PATCH", path, change);
      const label = JSON.stringify(change);
      if (saved.status !== 200) return `${label} gave ${saved.status}`;
      for (const [flag, value] of Object.entries(change)) {
        if (saved.body.project[flag] !== value) return `${label} wasn't saved`;
      }
      const seen = (await call(null, "GET", path)).status;
      if (seen !== visitorSees) return `visitor got ${seen} after ${label}`;
    }
    return "ok";
  } finally {
    const restored = await call(cookies.officer, "PATCH", path, { archived: true, isPublic: true });
    if (restored.status !== 200) console.error(`Couldn't archive project ${id} again (status ${restored.status}). Do it by hand.`);
  }
}

// --- Run ------------------------------------------------------------------------

async function main() {
  const cookies = { visitor: null };
  for (const role of ["member", "lead", "officer"]) cookies[role] = await login(role);
  const list = checks(await findIds(cookies));

  let failed = 0;
  const rows = [];
  for (const check of list) {
    const got = [];
    for (const [i, role] of ROLES.entries()) {
      if (check.expect[i] === null) { got.push("—"); continue; }
      const result = check.roundTrip
        ? await check.roundTrip(cookies)
        : (await call(cookies[role], check.method, check.path, check.body)).status;
      const ok = result === check.expect[i];
      if (!ok) failed += 1;
      got.push(ok ? String(result) : `${result}≠${check.expect[i]}`);
    }
    rows.push({ check: check.name, visitor: got[0], member: got[1], lead: got[2], officer: got[3] });
  }
  console.table(rows);
  console.log(failed ? `${failed} result(s) differ from the plan (shown as got≠expected).` : "Every role got what the plan allows.");
  process.exitCode = failed ? 1 : 0;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
