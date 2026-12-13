// W4D2-BE: An event's attendee list (officers only).
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import {
  attendanceSelect, attendanceOrder, toAttendance, respond, badId, checkEventExists, meetingFailure,
} from "@/lib/meetings";

// GET /api/events/[id]/attendance → 200 { attendance }: everyone marked present
// or absent, by name. People never marked aren't listed.
export async function GET(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const eventId = parseId((await params).id);
  if (!eventId) return badId("attendance");
  try {
    const missing = await checkEventExists(prisma, eventId);
    if (missing) return missing;
    const rows = await prisma.attendance.findMany({ where: { eventId }, select: attendanceSelect, orderBy: attendanceOrder });
    return respond({ attendance: rows.map(toAttendance) });
  } catch (error) { return meetingFailure(error); }
}
