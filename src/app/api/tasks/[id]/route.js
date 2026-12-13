// W4D1-BE: Edit one task (officers: anything; the assignee: only its status)
// and delete it (officers only; Nergis approved deleting tasks, Dec 13, 2026).
import { prisma } from "@/lib/db";
import { requireOfficer, requireUser } from "@/lib/permissions";
// Task IDs follow the same whole-number rule as project IDs.
import { parseProjectId as parseId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import {
  updateTaskSchema, taskSelect, toTask, toTaskData, respond, invalidTask, badTaskId, taskNotFound,
  denied, taskFailure, projectRoleOf, checkAssignee, recheckOfficer, lockTask,
} from "@/lib/tasks";

// PATCH /api/tasks/[id]: send only the fields that change → 200 { task }.
// Officers may change any field. Anyone else may send only { status }, and only
// for a task assigned to them on a project they're still on.
export async function PATCH(request, { params }) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const id = parseId((await params).id);
  if (!id) return badTaskId();
  const body = await readBody(request, updateTaskSchema, invalidTask);
  if (body.response) return body.response;
  const data = body.data;

  try {
    return await prisma.$transaction(async (tx) => {
      // Read the role again inside the transaction: a token can't be taken back,
      // and an officer demoted a moment ago must not reassign anything.
      const me = await tx.user.findUnique({ where: { id: auth.user.id }, select: { role: true } });
      if (!me) return respond({ error: "Not logged in." }, 401);
      const officer = me.role === "officer";

      // Anything but { status } is officer-only. Answer that before looking the task
      // up: the reply is then the same whether the task exists or not, so it gives
      // nothing away, and a just-demoted officer hears "not allowed", not "not found".
      if (!officer && Object.keys(data).some((key) => key !== "status")) {
        return denied("Only officers can change a task's details or who it's assigned to.");
      }

      const locked = await lockTask(tx, id);
      if (locked.response) return locked.response;
      const { task } = locked;

      if (officer) {
        const badAssignee = "assigneeId" in data ? await checkAssignee(tx, task.projectId, data.assigneeId) : null;
        if (badAssignee) return badAssignee;
      } else {
        // Someone outside the project gets "not found", so task ids can't be probed.
        if (!(await projectRoleOf(tx, task.projectId, auth.user.id))) return taskNotFound();
        if (task.assigneeId !== auth.user.id) return denied("You can only change the status of tasks assigned to you.");
      }

      const row = await tx.task.update({ where: { id }, data: toTaskData(data), select: taskSelect });
      return respond({ task: toTask(row) });
    });
  } catch (error) { return taskFailure(error); }
}

// DELETE /api/tasks/[id]: officers only → 204 with no body. Nothing else points
// at a task, so deleting it can't break other records.
export async function DELETE(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = parseId((await params).id);
  if (!id) return badTaskId();

  try {
    return await prisma.$transaction(async (tx) => {
      const locked = await lockTask(tx, id);
      if (locked.response) return locked.response;
      const notOfficer = await recheckOfficer(tx, auth.user.id);
      if (notOfficer) return notOfficer;
      await tx.task.delete({ where: { id } });
      return new Response(null, { status: 204 });
    });
  } catch (error) { return taskFailure(error); }
}
