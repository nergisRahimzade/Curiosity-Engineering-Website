// W4D3-FE: The data behind /officer/meetings and /officer/meetings/[id]. SERVER ONLY (Prisma).
//
// Like officer-tasks.js: ask the database whether this person is an officer
// right now BEFORE reading anything. The pages read Prisma directly instead of
// calling their own API; the notes and attendance use the same selects, order
// and shapes as the W4D2-BE routes (meetings.js), so both show the same thing.
// Writes never happen here: the page's forms send them to the API.
import { prisma } from "@/lib/db";
import { eventSelect, toEvent } from "@/lib/events";
import { ATTENDANCE_EVENT_TYPES, NOTE_EVENT_TYPES } from "@/lib/meeting-validation";
import { attendanceOrder, attendanceSelect, noteOrder, noteSelect, toAttendance, toNote } from "@/lib/meetings";
import { requireOfficer } from "@/lib/permissions";

// { status: 401 | 403 } for a refusal; anything else (database down) throws,
// so the route's error.js shows "couldn't load" instead of an empty page.
async function officerCheck() {
  const auth = await requireOfficer();
  if (!auth.response) return null;
  if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
  throw new Error("Officer permission check failed");
}

// toEvent() hides private project titles from the public. Officers may see them.
function toMeeting(row) {
  return { ...toEvent(row), project: row.project ? { id: row.project.id, title: row.project.title } : null };
}

// Every general and project meeting, newest first, split into upcoming and past
// at "now". Returns { status } or { upcoming, past }.
export async function getOfficerMeetings() {
  const refused = await officerCheck();
  if (refused) return refused;
  const rows = await prisma.event.findMany({
    where: { type: { in: ATTENDANCE_EVENT_TYPES } },
    select: eventSelect,
    orderBy: [{ startsAt: "desc" }, { id: "desc" }],
  });
  const now = Date.now();
  const meetings = rows.map(toMeeting);
  return {
    // Upcoming reads soonest first; past reads most recent first.
    upcoming: meetings.filter((m) => new Date(m.endsAt).getTime() >= now).reverse(),
    past: meetings.filter((m) => new Date(m.endsAt).getTime() < now),
  };
}

// One meeting with its notes, attendance and the people who can be marked.
// Returns { status: 401 | 403 | 404 } or { meeting, takesNotes, notes, people }.
// A conference or competition is "not a meeting" here (404), like a missing id.
//
// people: every club account (names only), so any member who came can be
// marked. For a project meeting, the project's people come first. Each has the
// mark saved so far, or null.
export async function getOfficerMeeting(id) {
  const refused = await officerCheck();
  if (refused) return refused;

  const row = await prisma.event.findUnique({ where: { id }, select: eventSelect });
  if (!row || !ATTENDANCE_EVENT_TYPES.includes(row.type)) return { status: 404 };
  const takesNotes = NOTE_EVENT_TYPES.includes(row.type);

  const [notes, marks, users, members] = await Promise.all([
    takesNotes ? prisma.meetingNote.findMany({ where: { eventId: id }, select: noteSelect, orderBy: noteOrder }) : [],
    prisma.attendance.findMany({ where: { eventId: id }, select: attendanceSelect, orderBy: attendanceOrder }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: [{ name: "asc" }, { id: "asc" }] }),
    row.projectId ? prisma.projectMember.findMany({ where: { projectId: row.projectId }, select: { userId: true } }) : [],
  ]);

  const markOf = new Map(marks.map((mark) => [mark.userId, toAttendance(mark).status]));
  const onProject = new Set(members.map((member) => member.userId));
  const people = users
    .map((user) => ({ id: user.id, name: user.name, onProject: onProject.has(user.id), status: markOf.get(user.id) ?? null }))
    // Project people first; the order inside each group stays by name.
    .sort((a, b) => Number(b.onProject) - Number(a.onProject));

  return { meeting: toMeeting(row), takesNotes, notes: notes.map(toNote), people };
}
