// W4D4-BE: Shared RSVP form reads, checks and replies for the RSVP forms API.
//
// SERVER ONLY: it loads Prisma. The browser-safe rules (question types, Zod
// schemas) are in rsvp-validation.js.
//
// Who may do what (architecture, "rsvp_forms": "Members can fill; officers create"):
// - Read one form (to fill it): anyone logged in.
// - List forms, create, edit and delete them: officers only.
// W4D5-BE adds responses (architecture, "rsvp_responses": "Officers; members see their own"):
// - Save or change my own answers while the form is open: anyone logged in.
// - Read every response to a form: officers only.
import { prisma } from "@/lib/db";
import { eventSelect, toEvent } from "@/lib/events";

export { createFormSchema, updateFormSchema, responseBodySchema, answersSchemaFor } from "@/lib/rsvp-validation";
export { recheckOfficer } from "@/lib/permissions";

export const formSelect = {
  id: true,
  eventId: true,
  title: true,
  questions: true,
  closesAt: true,
  event: { select: eventSelect },
  _count: { select: { responses: true } },
};

// Newest event first, so the next meeting's form is near the top.
export const formOrder = [{ event: { startsAt: "desc" } }, { id: "desc" }];

// A form can still be filled until its closing time. No closing time = always open.
export function isOpen(closesAt, now = new Date()) {
  return !closesAt || closesAt.getTime() > now.getTime();
}

// The stored questions JSON → the list replies and the answer check use.
// "required" may be missing in stored JSON (the seeded form): it means false.
// (W4D5-BE moved this out of toForm, so both read the questions the same way.)
export function readQuestions(value) {
  return Array.isArray(value)
    ? value.map((question) => ({ ...question, required: question.required ?? false }))
    : [];
}

// Every form reply goes through toForm(). The event uses the public rules
// (toEvent hides a private project's title). responseCount is for officers only.
export function toForm(row, { forOfficer = false } = {}) {
  const event = toEvent(row.event);
  const form = {
    id: row.id,
    eventId: row.eventId,
    title: row.title,
    questions: readQuestions(row.questions),
    closesAt: row.closesAt ? row.closesAt.toISOString() : null,
    isOpen: isOpen(row.closesAt),
    event: {
      id: event.id, title: event.title, type: event.type, typeLabel: event.typeLabel,
      startsAt: event.startsAt, endsAt: event.endsAt, location: event.location,
    },
  };
  if (forOfficer) form.responseCount = row._count.responses;
  return form;
}

// A validated body → what Prisma saves (closesAt becomes a Date).
export function toFormData(data) {
  const result = { ...data };
  if ("closesAt" in result) result.closesAt = result.closesAt ? new Date(result.closesAt) : null;
  return result;
}

// --- Replies -------------------------------------------------------------------------

export function respond(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
export function invalidForm(issues) {
  return respond({ error: "Invalid RSVP form details.", errors: issues }, 400);
}
export function badFormId() {
  return invalidForm([{ path: ["formId"], message: "RSVP form IDs are whole numbers." }]);
}
export function formNotFound() {
  return respond({ error: "RSVP form not found." }, 404);
}
// 409 = the request is fine, but the form's current state doesn't allow it.
export function conflict(error) {
  return respond({ error }, 409);
}
export function rsvpFailure(error) {
  console.error("RSVP API failed:", error?.code ?? error?.name);
  return respond({ error: "Unable to load or save RSVP forms. Please try again later." }, 500);
}

// --- Checks inside a transaction -------------------------------------------------------

// Locks one form until the transaction ends, and counts its responses, so a
// response can't arrive between "nobody has answered" and changing the questions.
// W4D5-BE's response route locks the form the same way before saving.
// Returns { form: { responseCount } } or { response: 404 }.
export async function lockForm(tx, id) {
  const rows = await tx.$queryRaw`SELECT id FROM rsvp_forms WHERE id = ${id} FOR UPDATE`;
  if (!rows.length) return { response: formNotFound() };
  const responseCount = await tx.rsvpResponse.count({ where: { formId: id } });
  return { form: { responseCount } };
}

// --- Responses (W4D5-BE) ---------------------------------------------------------------

export const responseSelect = {
  id: true,
  formId: true,
  answers: true,
  createdAt: true,
  user: { select: { id: true, name: true } },
};

// Oldest first, so officers read the list in the order people answered.
export const responseOrder = [{ createdAt: "asc" }, { id: "asc" }];

// Every response reply goes through toResponse(). The person is { id, name }
// only: officers need to know who answered, not their email. answers line up
// with the form's questions (null = left blank).
export function toResponse(row) {
  return {
    id: row.id,
    formId: row.formId,
    user: { id: row.user.id, name: row.user.name },
    answers: Array.isArray(row.answers) ? row.answers : [],
    createdAt: row.createdAt.toISOString(),
  };
}

export function invalidResponse(issues) {
  return respond({ error: "Invalid RSVP answers.", errors: issues }, 400);
}
export const FORM_CLOSED = "This RSVP form is closed, so answers can't be saved or changed.";

// The signed-in person's own response to one form, or null (not answered yet).
export async function getMyResponse(formId, userId) {
  const row = await prisma.rsvpResponse.findUnique({
    where: { formId_userId: { formId, userId } },
    select: responseSelect,
  });
  return row ? toResponse(row) : null;
}

// "My upcoming RSVPs" for the dashboard (architecture, "Pages and routes"):
// every form whose event hasn't ended yet, soonest first, each with whether I
// have answered. Closed forms stay in the list so I can still see my answer.
export async function getMyRsvps(userId, now = new Date()) {
  const rows = await prisma.rsvpForm.findMany({
    where: { event: { endsAt: { gte: now } } },
    select: {
      ...formSelect,
      // Only my own response, never anyone else's.
      responses: { where: { userId }, select: { id: true } },
    },
    orderBy: [{ event: { startsAt: "asc" } }, { id: "asc" }],
  });
  return rows.map((row) => ({ ...toForm(row), answered: row.responses.length > 0 }));
}
