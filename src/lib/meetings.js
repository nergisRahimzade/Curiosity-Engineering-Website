// W4D2-BE: Shared reads, checks and replies for the meeting notes and attendance APIs.
//
// SERVER ONLY. Officers only, as the plan's W4D2-BE says ("Meeting notes API and
// attendance API (officer only)"). Whether project leads should also see their
// project's notes is still an open question in the architecture doc.
import { NOTE_EVENT_TYPES, ATTENDANCE_EVENT_TYPES, ATTENDANCE_STATUS_LABELS } from "@/lib/meeting-validation";

export { noteSchema, attendanceSchema } from "@/lib/meeting-validation";

// --- Shapes ------------------------------------------------------------------------

export const noteSelect = {
  id: true,
  eventId: true,
  content: true,
  createdAt: true,
  author: { select: { id: true, name: true } },
};
export function toNote(row) {
  return { id: row.id, eventId: row.eventId, content: row.content, createdAt: row.createdAt.toISOString(), author: row.author };
}
// Newest first; id breaks ties between notes saved in the same millisecond.
export const noteOrder = [{ createdAt: "desc" }, { id: "desc" }];

export const attendanceSelect = { eventId: true, userId: true, status: true, user: { select: { id: true, name: true } } };
export function toAttendance(row) {
  return { eventId: row.eventId, userId: row.userId, name: row.user.name, status: row.status, statusLabel: ATTENDANCE_STATUS_LABELS[row.status] ?? row.status };
}
// Alphabetical by name, like an attendee sheet.
export const attendanceOrder = [{ user: { name: "asc" } }, { userId: "asc" }];

// --- Replies -----------------------------------------------------------------------
// Meeting records are private, so nothing is stored by browsers or proxies.

export function respond(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
export function invalid(kind, issues) {
  return respond({ error: `Invalid ${kind} details.`, errors: issues }, 400);
}
export function badId(kind, path = "id") {
  return invalid(kind, [{ path: [path], message: "Use a whole-number ID from 1 to 2147483647." }]);
}
export function notFound(what) {
  return respond({ error: `${what} not found.` }, 404);
}
export function meetingFailure(error) {
  // Log only the code/name: full errors can contain queries.
  console.error("Meetings API failed:", error?.code ?? error?.name);
  return respond({ error: "Unable to load or save meeting records. Please try again later." }, 500);
}

// --- Events ------------------------------------------------------------------------

// Is there an event with this id? (Reads, no lock.) Returns a 404 reply or null.
export async function checkEventExists(db, id) {
  const event = await db.event.findUnique({ where: { id }, select: { id: true } });
  return event ? null : notFound("Event");
}

// Locks the event row for a write, so the event can't be deleted or have its
// type changed halfway through, and checks it may hold this kind of record
// (allowedTypes null = any type). Returns a 404/400 reply, or null when the
// write may go ahead.
async function lockEvent(tx, id, allowedTypes, kind, message) {
  const rows = await tx.$queryRaw`SELECT type::text AS type FROM events WHERE id = ${id} FOR UPDATE`;
  if (!rows.length) return notFound("Event");
  if (allowedTypes && !allowedTypes.includes(rows[0].type)) return invalid(kind, [{ path: ["eventId"], message }]);
  return null;
}
export const lockNoteEvent = (tx, id) =>
  lockEvent(tx, id, NOTE_EVENT_TYPES, "note", "Meeting notes can only be added to project meetings.");
export const lockAttendanceEvent = (tx, id) =>
  lockEvent(tx, id, ATTENDANCE_EVENT_TYPES, "attendance", "Attendance can only be taken for general or project meetings.");

// Edits and deletes of records that already exist lock the event without the type
// check: if an officer later changes the event's type, its old records can still
// be fixed or removed. Always the event first, then the note: the same order everywhere.
export const lockAnyEvent = (tx, id) => lockEvent(tx, id, null);
