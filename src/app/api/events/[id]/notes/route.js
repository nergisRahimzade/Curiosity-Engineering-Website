// W4D2-BE: An event's meeting notes: officers list and add them.
import { prisma } from "@/lib/db";
import { recheckOfficer, requireOfficer } from "@/lib/permissions";
// Event IDs follow the same whole-number rule as project IDs.
import { parseProjectId as parseId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import {
  noteSchema, noteSelect, noteOrder, toNote, respond, invalid, badId, checkEventExists, lockNoteEvent, meetingFailure,
} from "@/lib/meetings";

// GET /api/events/[id]/notes → 200 { notes }, newest first.
export async function GET(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const eventId = parseId((await params).id);
  if (!eventId) return badId("note");
  try {
    const missing = await checkEventExists(prisma, eventId);
    if (missing) return missing;
    const rows = await prisma.meetingNote.findMany({ where: { eventId }, select: noteSelect, orderBy: noteOrder });
    return respond({ notes: rows.map(toNote) });
  } catch (error) { return meetingFailure(error); }
}

// POST /api/events/[id]/notes: body { content } → 201 { note }. Project meetings only.
export async function POST(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const eventId = parseId((await params).id);
  if (!eventId) return badId("note");
  const body = await readBody(request, noteSchema, (issues) => invalid("note", issues));
  if (body.response) return body.response;
  try {
    return await prisma.$transaction(async (tx) => {
      const problem = (await lockNoteEvent(tx, eventId)) ?? (await recheckOfficer(tx, auth.user.id));
      if (problem) return problem;
      // The author is always the officer saving the note, never a body field.
      const row = await tx.meetingNote.create({
        data: { eventId, content: body.data.content, authorId: auth.user.id },
        select: noteSelect,
      });
      return respond({ note: toNote(row) }, 201);
    });
  } catch (error) { return meetingFailure(error); }
}
