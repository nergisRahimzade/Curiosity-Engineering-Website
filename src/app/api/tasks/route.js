// W4D1-BE: A project's task list (officers and that project's people) and
// officer-only task creation.
import { prisma } from "@/lib/db";
import { requireOfficer, requireUser } from "@/lib/permissions";
import { parseProjectId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import { withProject } from "@/lib/project-management";
import {
  createTaskSchema, taskSelect, toTask, toTaskData, respond, invalidTask, denied, taskFailure,
  projectRoleOf, checkAssignee, recheckOfficer,
} from "@/lib/tasks";

const NOT_ON_PROJECT = "Only officers and people on this project can see its tasks.";

// GET /api/tasks?projectId=7 → 200 { tasks }, soonest due date first.
export async function GET(request) {
  // Who is asking comes first (this also reads the cookie, so the route is never prerendered).
  const auth = await requireUser();
  if (auth.response) return auth.response;

  const projectId = parseProjectId(new URL(request.url).searchParams.get("projectId"));
  if (!projectId) return invalidTask([{ path: ["projectId"], message: "Add ?projectId= with a whole-number project ID." }]);

  try {
    // Non-officers: membership first, so someone outside a project gets the same
    // 403 whether or not it exists, and can't use this to find project ids.
    if (auth.user.role !== "officer" && !(await projectRoleOf(prisma, projectId, auth.user.id))) {
      return denied(NOT_ON_PROJECT);
    }
    // Archived projects are treated as gone everywhere (W3D1).
    const project = await prisma.project.findFirst({ where: { id: projectId, archived: false }, select: { id: true } });
    if (!project) return respond({ error: "Project not found." }, 404);

    const rows = await prisma.task.findMany({
      where: { projectId },
      select: taskSelect,
      // Tasks without a due date go last; id keeps the order stable.
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { id: "asc" }],
    });
    return respond({ tasks: rows.map(toTask) });
  } catch (error) { return taskFailure(error); }
}

// POST /api/tasks: officers only. Body: { projectId, title, description?,
// status?, dueDate?, assigneeId? } → 201 { task }.
export async function POST(request) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const body = await readBody(request, createTaskSchema, invalidTask);
  if (body.response) return body.response;
  const { projectId, ...data } = body.data;

  try {
    // withProject locks the project row and answers 404 for a missing or archived project.
    return await withProject(projectId, async (tx) => {
      const notOfficer = await recheckOfficer(tx, auth.user.id);
      if (notOfficer) return notOfficer;
      const badAssignee = await checkAssignee(tx, projectId, data.assigneeId);
      if (badAssignee) return badAssignee;
      // The creator is always the officer making the request, never a body field.
      const row = await tx.task.create({
        data: { ...toTaskData(data), projectId, createdById: auth.user.id },
        select: taskSelect,
      });
      return respond({ task: toTask(row) }, 201);
    });
  } catch (error) { return taskFailure(error); }
}
