// W3D4-BE: Public read of one event, and officer-only edit and delete.
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { getEvent, eventSelect, toEvent } from "@/lib/events";
// Event IDs follow the same whole-number rule as project IDs.
import { parseProjectId as parseId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import {
  updateEventSchema, endsAfterStart, toEventData, checkEventProject,
  respond, invalidEvent, badEventId, eventNotFound, eventFailure,
} from "@/lib/event-api";

// GET /api/events/[id]: anyone. 200 { event } or 404.
export async function GET(request, { params }) {
  await connection();
  const id = parseId((await params).id);
  if (!id) return badEventId();
  try {
    const event = await getEvent(id);
    return event ? respond({ event }) : eventNotFound();
  } catch (error) { return eventFailure(error); }
}

// PATCH /api/events/[id]: officers only. Send only the fields that change;
// null clears location or projectId. → 200 { event }.
export async function PATCH(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = parseId((await params).id);
  if (!id) return badEventId();
  const body = await readBody(request, updateEventSchema, invalidEvent);
  if (body.response) return body.response;
  const data = toEventData(body.data);
  try {
    return await prisma.$transaction(async (tx) => {
      // Lock this event's row until the save finishes. Otherwise two officers
      // editing at once (one moves the start, one moves the end) could
      // together save an event that ends before it starts.
      const rows = await tx.$queryRaw`SELECT id FROM events WHERE id = ${id} FOR UPDATE`;
      if (!rows.length) return eventNotFound();
      const current = await tx.event.findUnique({ where: { id }, select: { startsAt: true, endsAt: true } });

      // Check the times the event will have after this edit.
      if (!endsAfterStart(data.startsAt ?? current.startsAt, data.endsAt ?? current.endsAt)) {
        return invalidEvent([{ path: ["endsAt"], message: "End time must be after the start time." }]);
      }
      if (data.projectId) {
        const problem = await checkEventProject(tx, data.projectId);
        if (problem) return problem;
      }

      const row = await tx.event.update({ where: { id }, data, select: eventSelect });
      return respond({ event: toEvent(row) });
    });
  } catch (error) {
    if (error?.code === "P2003") return invalidEvent([{ path: ["projectId"], message: "No active project has this ID." }]);
    return eventFailure(error);
  }
}

// DELETE /api/events/[id]: officers only. → 204 with no body.
export async function DELETE(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = parseId((await params).id);
  if (!id) return badEventId();
  try {
    await prisma.event.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch (error) {
    // P2025 = no event with this id.
    if (error?.code === "P2025") return eventNotFound();
    // P2003 = the database refused because records still point at this event
    // (schema.prisma uses onDelete: Restrict). That keeps meeting history.
    if (error?.code === "P2003") {
      return respond({
        error: "This event has meeting notes, attendance, an RSVP form or sent reminders, so it can't be deleted.",
      }, 409);
    }
    return eventFailure(error);
  }
}
