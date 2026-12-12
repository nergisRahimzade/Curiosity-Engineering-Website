// W3D4-BE: Events API request validation (Zod), database checks and safe responses.
import { z } from "zod";
// W3D5-FE: Validation can now run in forms without importing the database.
import { EVENT_TYPES } from "@/lib/event-types";

// Largest id a PostgreSQL Int column can hold (same limit as permissions.js).
const MAX_INT_ID = 2147483647;

// A moment in time with its time zone written out: "2027-01-12T18:00:00-08:00"
// or "2027-01-13T02:00:00Z". A time without a zone ("2027-01-12T18:00") is
// rejected, because the server can't know whether it meant Pacific or UTC.
const moment = z.iso.datetime({ offset: true, message: "Use a date and time with a time zone, e.g. 2027-01-12T18:00:00-08:00." });

// Forms send "" for an empty box, so an empty location is saved as null.
const location = z.string().trim().max(300).transform((value) => value || null).nullable();

const fields = z.object({
  title: z.string().trim().min(1).max(200),
  type: z.enum(EVENT_TYPES),
  startsAt: moment,
  endsAt: moment,
  location: location.optional(),
  // null = not linked to a project (e.g. a general meeting).
  projectId: z.number().int().min(1).max(MAX_INT_ID).nullable().optional(),
}).strict();

// The one place for the "ends after it starts" rule. Takes strings or Dates.
export function endsAfterStart(startsAt, endsAt) {
  return new Date(endsAt) > new Date(startsAt);
}
const timesIssue = { message: "End time must be after the start time.", path: ["endsAt"] };

export const createEventSchema = fields.refine(
  ({ startsAt, endsAt }) => endsAfterStart(startsAt, endsAt), timesIssue,
);

// An edit sends only the fields that change. If only one of the two times is
// sent, the route checks it against the saved event instead.
export const updateEventSchema = fields.partial()
  .refine((value) => Object.keys(value).length > 0, "Send at least one event field.")
  .refine(({ startsAt, endsAt }) => !startsAt || !endsAt || endsAfterStart(startsAt, endsAt), timesIssue);

// GET /api/events?from=...&to=...&type=...&limit=... (all optional).
// Unknown query parameters are ignored, as most web APIs do.
export const eventListQuerySchema = z.object({
  from: moment.optional(),
  to: moment.optional(),
  type: z.enum(EVENT_TYPES).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
}).refine(({ from, to }) => !from || !to || endsAfterStart(from, to), {
  message: "'to' must be after 'from'.", path: ["to"],
});

// Validated strings → the values Prisma saves (times become Date objects).
export function toEventData(data) {
  const result = { ...data };
  if (result.startsAt) result.startsAt = new Date(result.startsAt);
  if (result.endsAt) result.endsAt = new Date(result.endsAt);
  return result;
}

// A linked project must exist and not be archived. Archived projects are
// treated as gone elsewhere too (W3D1), so new events can't point at them.
// Returns a 400 response, or null when the project is fine.
export async function checkEventProject(db, projectId) {
  const project = await db.project.findUnique({ where: { id: projectId }, select: { archived: true } });
  if (project && !project.archived) return null;
  return invalidEvent([{ path: ["projectId"], message: "No active project has this ID." }]);
}

// Responses. Event data is cheap to fetch and changes when officers edit it,
// so nothing is stored by browsers or proxies (no-store), like the other APIs.
export function respond(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
export function invalidEvent(issues) {
  return respond({ error: "Invalid event details.", errors: issues }, 400);
}
export function badEventId() {
  return invalidEvent([{ path: ["id"], message: `Use a whole-number event ID from 1 to ${MAX_INT_ID}.` }]);
}
export function eventNotFound() {
  return respond({ error: "Event not found." }, 404);
}
export function eventFailure(error) {
  // Log only the code/name: full errors can contain queries.
  console.error("Events API failed:", error?.code ?? error?.name);
  return respond({ error: "Unable to load or save events. Please try again later." }, 500);
}
