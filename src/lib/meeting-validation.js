// W4D2-BE: Meeting notes and attendance rules (Zod), shared by the API and the
// W4D3-FE officer meeting page. Browser-safe: only Zod, no database.
import { z } from "zod";

// Which events may hold what (Nergis, Dec 13, 2026, from the plan's wording):
// notes come "from project meetings"; attendance is "who came to a meeting".
export const NOTE_EVENT_TYPES = ["project_meeting"];
export const ATTENDANCE_EVENT_TYPES = ["general_meeting", "project_meeting"];

// The attendance_status enum in schema.prisma, with the words pages show.
export const ATTENDANCE_STATUS_LABELS = { present: "Present", absent: "Absent" };
export const ATTENDANCE_STATUSES = Object.keys(ATTENDANCE_STATUS_LABELS);

// A note is plain text. 20,000 characters is a long meeting's notes with room to spare.
export const noteSchema = z.object({
  content: z.string().trim().min(1, "Write the note first.").max(20000),
}).strict();

export const attendanceSchema = z.object({
  status: z.enum(ATTENDANCE_STATUSES),
}).strict();
