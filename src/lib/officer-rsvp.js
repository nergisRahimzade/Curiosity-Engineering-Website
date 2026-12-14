// W4D5-FE: The data behind /officer/rsvp and its builder pages. SERVER ONLY (Prisma).
//
// Like officer-meetings.js: ask the database whether this person is an officer
// right now BEFORE reading anything. The reads reuse the API's selects and
// shapes (rsvp.js), so the pages and the API show the same thing. Writes never
// happen here: the builder sends them to the W4D4-BE/W4D5-BE API.
import { prisma } from "@/lib/db";
import { eventSelect } from "@/lib/events";
import { requireOfficer } from "@/lib/permissions";
import { formOrder, formSelect, responseOrder, responseSelect, toForm, toResponse } from "@/lib/rsvp";

// { status: 401 | 403 } for a refusal; anything else (database down) throws,
// so the route's error.js shows "couldn't load" instead of an empty page.
async function officerCheck() {
  const auth = await requireOfficer();
  if (!auth.response) return null;
  if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
  throw new Error("Officer permission check failed");
}

// Officers may see a private project's title (toForm hides it, like the public calendar).
function withProject(form, row) {
  const project = row.event.project;
  return { ...form, event: { ...form.event, project: project ? { id: project.id, title: project.title } : null } };
}

// Every form, newest event first, with its response count. { status } or { forms }.
export async function getOfficerRsvpForms() {
  const refused = await officerCheck();
  if (refused) return refused;
  const rows = await prisma.rsvpForm.findMany({ select: formSelect, orderBy: formOrder });
  return { forms: rows.map((row) => withProject(toForm(row, { forOfficer: true }), row)) };
}

// Events that can still get a form: not ended yet, and without one (an event
// has at most one form). Soonest first. { status } or { events }.
export async function getEventsWithoutForm() {
  const refused = await officerCheck();
  if (refused) return refused;
  // Read the clock only after the login check: with cacheComponents, Next
  // refuses a page that reads the time before it reads request data (cookies).
  const now = new Date();
  const rows = await prisma.event.findMany({
    where: { rsvpForm: null, endsAt: { gte: now } },
    select: eventSelect,
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  });
  return {
    events: rows.map((row) => ({
      id: row.id, title: row.title, startsAt: row.startsAt.toISOString(),
      projectTitle: row.project?.title ?? null,
    })),
  };
}

// One form with every response, oldest answer first.
// { status: 401 | 403 | 404 } or { form, responses }.
export async function getOfficerRsvpForm(id) {
  const refused = await officerCheck();
  if (refused) return refused;
  const [row, responses] = await Promise.all([
    prisma.rsvpForm.findUnique({ where: { id }, select: formSelect }),
    prisma.rsvpResponse.findMany({ where: { formId: id }, select: responseSelect, orderBy: responseOrder }),
  ]);
  if (!row) return { status: 404 };
  return { form: withProject(toForm(row, { forOfficer: true }), row), responses: responses.map(toResponse) };
}
