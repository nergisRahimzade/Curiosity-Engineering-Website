// W4D2-BE: Edit or delete one meeting note (officers; Nergis approved edits and
// deletes, Dec 13, 2026). The author stays the officer who first wrote it.
import { prisma } from "@/lib/db";
import { recheckOfficer, requireOfficer } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import {
  noteSchema, noteSelect, toNote, respond, invalid, badId, notFound, lockAnyEvent, meetingFailure,
} from "@/lib/meetings";

// Both ids from the URL, or a 400 reply.
async function readIds(params) {
  const { id, noteId } = await params;
  const eventId = parseId(id);
  const note = parseId(noteId);
  if (!eventId) return { response: badId("note") };
  if (!note) return { response: badId("note", "noteId") };
  return { eventId, noteId: note };
}

// Locks the event, then the note, and checks the note belongs to this event
// (a note id from another event is "not found"). Then re-reads the officer role.
async function lockNote(tx, eventId, noteId, userId) {
  const eventProblem = await lockAnyEvent(tx, eventId);
  if (eventProblem) return eventProblem;
  const rows = await tx.$queryRaw`SELECT id FROM meeting_notes WHERE id = ${noteId} AND event_id = ${eventId} FOR UPDATE`;
  if (!rows.length) return notFound("Note");
  return recheckOfficer(tx, userId);
}

// PATCH /api/events/[id]/notes/[noteId]: body { content } → 200 { note }.
export async function PATCH(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const ids = await readIds(params);
  if (ids.response) return ids.response;
  const body = await readBody(request, noteSchema, (issues) => invalid("note", issues));
  if (body.response) return body.response;
  try {
    return await prisma.$transaction(async (tx) => {
      const problem = await lockNote(tx, ids.eventId, ids.noteId, auth.user.id);
      if (problem) return problem;
      const row = await tx.meetingNote.update({ where: { id: ids.noteId }, data: { content: body.data.content }, select: noteSelect });
      return respond({ note: toNote(row) });
    });
  } catch (error) { return meetingFailure(error); }
}

// DELETE /api/events/[id]/notes/[noteId] → 204 with no body.
export async function DELETE(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const ids = await readIds(params);
  if (ids.response) return ids.response;
  try {
    return await prisma.$transaction(async (tx) => {
      const problem = await lockNote(tx, ids.eventId, ids.noteId, auth.user.id);
      if (problem) return problem;
      await tx.meetingNote.delete({ where: { id: ids.noteId } });
      return new Response(null, { status: 204 });
    });
  } catch (error) { return meetingFailure(error); }
}
