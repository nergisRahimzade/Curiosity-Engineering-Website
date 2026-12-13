// W4D1-FE: The data behind /officer/tasks. SERVER ONLY (Prisma).
//
// Like officer-content.js (W3D5-FE): ask the database whether this person is an
// officer right now BEFORE reading anything. The page reads Prisma directly
// instead of calling its own API over HTTP; the queries use the same select and
// order as GET /api/tasks (taskSelect, taskOrder, toTask in tasks.js), so both
// show the same thing. Writes never happen here: the form sends them to the API.
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { taskOrder, taskSelect, toTask } from "@/lib/tasks";

// Returns { status: 401 | 403 }, or { projects, project, members, tasks }.
// project is null when none is chosen, or when the chosen one is missing or
// archived (the page says so). A database failure throws, so the route's
// error.js shows "couldn't load" instead of an empty list.
export async function getOfficerTasks(projectId) {
  const auth = await requireOfficer();
  if (auth.response) {
    if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
    throw new Error("Officer permission check failed");
  }

  // Archived projects are hidden, as everywhere else (W3D1). Private ones are
  // included: officers assign work before a project is published.
  const projects = await prisma.project.findMany({
    where: { archived: false },
    select: { id: true, title: true, isPublic: true },
    orderBy: { title: "asc" },
  });
  const project = projects.find((row) => row.id === projectId) ?? null;
  if (!project) return { projects, project: null, members: [], tasks: [] };

  const [members, rows] = await Promise.all([
    // Only people on this project can be assigned (the API checks this too).
    prisma.projectMember.findMany({
      where: { projectId },
      select: { projectRole: true, user: { select: { id: true, name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
    prisma.task.findMany({ where: { projectId }, select: taskSelect, orderBy: taskOrder }),
  ]);
  return {
    projects,
    project,
    members: members.map(({ projectRole, user }) => ({ id: user.id, name: user.name, projectRole })),
    tasks: rows.map(toTask),
  };
}
