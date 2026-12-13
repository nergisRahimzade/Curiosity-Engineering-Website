// W4D2-FE: Protected task reads for /projects/[id]/tasks and the dashboard.
//
// SERVER ONLY: it loads Prisma. Never import it into a "use client" file.
//
// Like project-editor.js, these stand in for API reads so the pages don't call
// their own API over HTTP. They use the same rules and helpers as the API:
//   getProjectTasks(id) ↔ GET /api/tasks?projectId=  (src/app/api/tasks/route.js)
//   getMyProjects()     ↔ GET /api/me/projects       (src/app/api/me/projects/route.js)
// "My tasks" is getMyTasks() in tasks.js, shared with GET /api/me/tasks.
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/permissions";
import { refusal } from "@/lib/project-editor";
import { projectRoleOf, taskOrder, taskSelect, toTask } from "@/lib/tasks";

// A project's tasks for an officer or someone on the project.
// Returns { viewer, project, tasks } or { status: 401 | 403 | 404 }.
// Non-officers are checked for membership first, so someone outside the project
// gets 403 whether it exists or not (the same rule as the API).
export async function getProjectTasks(projectId) {
  const auth = await requireUser();
  if (auth.response) return refusal(auth.response);
  const { id: userId, role } = auth.user;

  if (role !== "officer" && !(await projectRoleOf(prisma, projectId, userId))) return { status: 403 };

  // Archived projects count as gone (W3D1).
  const project = await prisma.project.findFirst({ where: { id: projectId, archived: false }, select: { id: true, title: true } });
  if (!project) return { status: 404 };

  const rows = await prisma.task.findMany({ where: { projectId }, select: taskSelect, orderBy: taskOrder });
  return { viewer: { id: userId }, project, tasks: rows.map(toTask) };
}

// The live projects I'm on, for "My projects" on the dashboard: { id, title, projectRole }.
export async function getMyProjects(userId) {
  const rows = await prisma.projectMember.findMany({
    where: { userId, project: { archived: false } },
    select: { projectRole: true, project: { select: { id: true, title: true } } },
    orderBy: { project: { title: "asc" } },
  });
  return rows.map(({ project, projectRole }) => ({ ...project, projectRole }));
}
