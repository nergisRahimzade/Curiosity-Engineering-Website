// W3D5-FE: Officer reads. Check the current database role before any content query.
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { managedProjectSelect, publicProjectSelect, toManagedProject, toProject } from "@/lib/projects";
import { getActivities } from "@/lib/activities";
import { getEvents } from "@/lib/events";

export async function getOfficerContent(kind) {
  const auth = await requireOfficer();
  if (auth.response) {
    if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
    throw new Error("Officer permission check failed");
  }
  if (!kind) return { user: { name: auth.user.name } };

  // Unlike the public project API, officers need unpublished projects too.
  // Match project-editor's active-only rule; load no membership or overview data.
  let projects = [];
  if (kind === "projects" || kind === "events") {
    const rows = await prisma.project.findMany({
      where: { archived: false },
      select: { ...publicProjectSelect, isPublic: true },
      orderBy: { id: "desc" },
    });
    projects = rows.map((row) => ({ ...toProject(row), isPublic: row.isPublic }));
  }
  const records = kind === "projects" ? projects
    : kind === "activities" ? await getActivities() : await getEvents();
  // Frontend 6: every other page hides archived projects, so the editor lists
  // them separately, where an officer can bring one back.
  const archived = kind === "projects"
    ? (await prisma.project.findMany({ where: { archived: true }, select: managedProjectSelect, orderBy: { id: "desc" } })).map(toManagedProject)
    : [];
  return { records, archived, projects: projects.map(({ id, title, isPublic }) => ({ id, title, isPublic })) };
}
