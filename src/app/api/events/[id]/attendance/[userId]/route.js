// W4D2-BE: Mark one person present or absent at a meeting, or remove the mark
// (officers only). The table's key is (event, user), so a person has one mark
// per meeting: marking again replaces it, never adds a second row.
import { prisma } from "@/lib/db";
import { recheckOfficer, requireOfficer } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import {
  attendanceSchema, attendanceSelect, toAttendance, respond, invalid, badId, notFound,
  lockAttendanceEvent, lockAnyEvent, meetingFailure,
} from "@/lib/meetings";

async function readIds(params) {
  const { id, userId } = await params;
  const eventId = parseId(id);
  const user = parseId(userId);
  if (!eventId) return { response: badId("attendance") };
  if (!user) return { response: badId("attendance", "userId") };
  return { eventId, userId: user };
}

// PUT /api/events/[id]/attendance/[userId]: body { status: "present" | "absent" }
// → 200 { attendance }. General and project meetings only.
export async function PUT(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const ids = await readIds(params);
  if (ids.response) return ids.response;
  const body = await readBody(request, attendanceSchema, (issues) => invalid("attendance", issues));
  if (body.response) return body.response;
  try {
    return await prisma.$transaction(async (tx) => {
      const problem = (await lockAttendanceEvent(tx, ids.eventId)) ?? (await recheckOfficer(tx, auth.user.id));
      if (problem) return problem;
      // Any club account can attend a meeting; it just has to exist.
      const person = await tx.user.findUnique({ where: { id: ids.userId }, select: { id: true } });
      if (!person) return notFound("User");
      const key = { eventId_userId: { eventId: ids.eventId, userId: ids.userId } };
      const row = await tx.attendance.upsert({
        where: key,
        create: { eventId: ids.eventId, userId: ids.userId, status: body.data.status },
        update: { status: body.data.status },
        select: attendanceSelect,
      });
      return respond({ attendance: toAttendance(row) });
    });
  } catch (error) { return meetingFailure(error); }
}

// DELETE /api/events/[id]/attendance/[userId] → 204, e.g. someone marked by mistake.
export async function DELETE(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const ids = await readIds(params);
  if (ids.response) return ids.response;
  try {
    return await prisma.$transaction(async (tx) => {
      const problem = (await lockAnyEvent(tx, ids.eventId)) ?? (await recheckOfficer(tx, auth.user.id));
      if (problem) return problem;
      const { count } = await tx.attendance.deleteMany({ where: { eventId: ids.eventId, userId: ids.userId } });
      if (!count) return notFound("Attendance mark");
      return new Response(null, { status: 204 });
    });
  } catch (error) { return meetingFailure(error); }
}
