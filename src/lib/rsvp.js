// W4D4-BE: Shared RSVP form reads, checks and replies for the RSVP forms API.
//
// SERVER ONLY: it loads Prisma. The browser-safe rules (question types, Zod
// schemas) are in rsvp-validation.js.
//
// Who may do what (architecture, "rsvp_forms": "Members can fill; officers create"):
// - Read one form (to fill it): anyone logged in.
// - List forms, create, edit and delete them: officers only.
// Responses come in W4D5-BE.
import { eventSelect, toEvent } from "@/lib/events";

export { createFormSchema, updateFormSchema } from "@/lib/rsvp-validation";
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

// Every form reply goes through toForm(). The event uses the public rules
// (toEvent hides a private project's title). responseCount is for officers only.
export function toForm(row, { forOfficer = false } = {}) {
  const event = toEvent(row.event);
  const form = {
    id: row.id,
    eventId: row.eventId,
    title: row.title,
    // "required" may be missing in stored JSON (the seeded form): it means false.
    questions: Array.isArray(row.questions)
      ? row.questions.map((question) => ({ ...question, required: question.required ?? false }))
      : [],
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
// (W4D5-BE's response route must lock the form the same way before saving.)
// Returns { form: { responseCount } } or { response: 404 }.
export async function lockForm(tx, id) {
  const rows = await tx.$queryRaw`SELECT id FROM rsvp_forms WHERE id = ${id} FOR UPDATE`;
  if (!rows.length) return { response: formNotFound() };
  const responseCount = await tx.rsvpResponse.count({ where: { formId: id } });
  return { form: { responseCount } };
}
