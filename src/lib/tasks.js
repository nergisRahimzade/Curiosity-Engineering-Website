// W4D1-BE: Shared task reads, checks and replies for the tasks API.
//
// SERVER ONLY: it loads Prisma. The browser-safe rules (statuses, Zod schemas)
// are in task-validation.js.
//
// Who may do what (architecture, "tasks" table and "Authorization"):
// - See a project's tasks: officers, and anyone on that project (member or lead).
// - Create, edit, assign or delete a task: officers only.
// - Change a task's status: officers, and the person the task is assigned to.
// Project roles are never in the login token, so every check reads the database.
import { prisma } from "@/lib/db";
import { TASK_STATUS_LABELS } from "@/lib/task-validation";

export { TASK_STATUSES, TASK_STATUS_LABELS, createTaskSchema, updateTaskSchema } from "@/lib/task-validation";

// The columns a task reply may load. Only names leave the server for the two
// people on a task, never emails or roles.
export const taskSelect = {
  id: true,
  projectId: true,
  title: true,
  description: true,
  status: true,
  dueDate: true,
  assignee: { select: { id: true, name: true } },
  createdBy: { select: { id: true, name: true } },
};

// The one task order: soonest due date first, tasks without one last; id keeps
// the order stable. W4D1-FE: the officer page shares it with the API.
export const taskOrder = [{ dueDate: { sort: "asc", nulls: "last" } }, { id: "asc" }];

// Every task reply goes through toTask(), so all routes and pages get one shape.
export function toTask(row) {
  return {
    id: row.id,
    projectId: row.projectId,
    title: row.title,
    description: row.description,
    status: row.status,
    // An old or hand-made row could hold any text; show it as it is.
    statusLabel: TASK_STATUS_LABELS[row.status] ?? row.status,
    // DATE column: keep the day only, read in UTC like project dates.
    dueDate: row.dueDate ? row.dueDate.toISOString().slice(0, 10) : null,
    assignee: row.assignee,
    createdBy: row.createdBy,
  };
}

// A validated body → the values Prisma saves (the due date becomes a Date).
export function toTaskData(data) {
  const result = { ...data };
  if ("dueDate" in result) result.dueDate = result.dueDate ? new Date(`${result.dueDate}T00:00:00.000Z`) : null;
  return result;
}

// --- Replies ---------------------------------------------------------------------
// Tasks change often and depend on who asks, so nothing is stored by browsers or proxies.

export function respond(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
export function invalidTask(issues) {
  return respond({ error: "Invalid task details.", errors: issues }, 400);
}
export function badTaskId() {
  return invalidTask([{ path: ["id"], message: "Use a whole-number task ID from 1 to 2147483647." }]);
}
export function taskNotFound() {
  return respond({ error: "Task not found." }, 404);
}
export function denied(error) {
  return respond({ error }, 403);
}
export function taskFailure(error) {
  // Log only the code/name: full errors can contain queries.
  console.error("Tasks API failed:", error?.code ?? error?.name);
  return respond({ error: "Unable to load or save tasks. Please try again later." }, 500);
}

// --- Database checks -------------------------------------------------------------

// This user's role on this project ("member" or "lead"), or null when they aren't on it.
export async function projectRoleOf(db, projectId, userId) {
  const membership = await db.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: { projectRole: true },
  });
  return membership?.projectRole ?? null;
}

// The assignee must be on the task's project. The database doesn't check this
// (W1D4 handoff), so the API does. Returns a 400 reply, or null when it's fine.
export async function checkAssignee(db, projectId, assigneeId) {
  if (assigneeId == null) return null;
  if (await projectRoleOf(db, projectId, assigneeId)) return null;
  return invalidTask([{ path: ["assigneeId"], message: "Choose someone who is on this project." }]);
}

// W4D2-BE: recheckOfficer moved to permissions.js (meetings use it too). Kept
// exported here so the task routes' imports don't change.
export { recheckOfficer } from "@/lib/permissions";

// Locks one task and its project until the transaction ends, so two people
// saving at once (or an archive) can't interleave. Always task first, then
// project, the same order in every route. Returns { task } or { response }:
// a missing task, or one whose project is archived, is "not found".
export async function lockTask(tx, id) {
  const tasks = await tx.$queryRaw`SELECT id, project_id AS "projectId", assignee_id AS "assigneeId" FROM tasks WHERE id = ${id} FOR UPDATE`;
  if (!tasks.length) return { response: taskNotFound() };
  const task = tasks[0];
  const projects = await tx.$queryRaw`SELECT archived FROM projects WHERE id = ${task.projectId} FOR UPDATE`;
  if (!projects.length || projects[0].archived) return { response: taskNotFound() };
  return { task };
}

// W4D2-BE: "My tasks": every task assigned to this user on a live project they
// are still on. Used by GET /api/me/tasks and by the W4D2-FE dashboard, so the
// rule lives in one place. Someone removed from a project stops seeing its tasks.
export async function getMyTasks(userId) {
  const rows = await prisma.task.findMany({
    where: { assigneeId: userId, project: { archived: false, members: { some: { userId } } } },
    select: { ...taskSelect, project: { select: { id: true, title: true } } },
    orderBy: taskOrder,
  });
  return rows.map((row) => ({ ...toTask(row), project: row.project }));
}
