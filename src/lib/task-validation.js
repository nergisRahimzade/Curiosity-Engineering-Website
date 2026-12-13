// W4D1-BE: Task rules (Zod), shared by the tasks API and the officer task form.
// Browser-safe: only Zod, no database, so a "use client" form can import it too.
import { z } from "zod";

// The status values Nergis approved (Dec 13, 2026). The tasks.status column is
// still free text (W1D4 handoff), so this list is the only place they're fixed:
// change it here and both the API and the form follow.
export const TASK_STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};
export const TASK_STATUSES = Object.keys(TASK_STATUS_LABELS);
// W4D2-FE: each status's Badge colour, moved here from /officer/tasks so the
// member pages use the same colours. The words always carry the meaning.
export const TASK_STATUS_TONES = { todo: "neutral", in_progress: "accent", done: "success" };

// Largest id a PostgreSQL Int column can hold (same limit as permissions.js).
const MAX_INT_ID = 2147483647;
const id = z.number().int().min(1).max(MAX_INT_ID);

// Forms send "" for an empty box, so an empty description is saved as null.
const description = z.string().trim().max(10000).transform((value) => value || null).nullable();

const fields = z.object({
  title: z.string().trim().min(1).max(200),
  description: description.optional(),
  status: z.enum(TASK_STATUSES),
  // A day without a time, like a project's dates: "2027-01-15". null = no due date.
  dueDate: z.iso.date().nullable().optional(),
  // null = not assigned yet. The API checks the person is on the task's project.
  assigneeId: id.nullable().optional(),
});

// POST /api/tasks. A new task starts as "todo" unless the officer picks another status.
export const createTaskSchema = fields.extend({
  projectId: id,
  status: z.enum(TASK_STATUSES).default("todo"),
}).strict();

// PATCH /api/tasks/[id]: only the fields that change. A task never moves to
// another project, so projectId isn't accepted here.
export const updateTaskSchema = fields.partial().strict().refine(
  (value) => Object.keys(value).length > 0, "Send at least one task field.",
);
