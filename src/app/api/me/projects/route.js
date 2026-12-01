// W3D2-BE: Dashboard projects for the signed-in user, including projects they lead.
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/permissions";
import { publicProjectSelect } from "@/lib/projects";
import { failure } from "@/lib/project-api";
import { json } from "@/lib/project-management";
export async function GET() {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  try {
    const memberships = await prisma.projectMember.findMany({ where: { userId: auth.user.id, project: { archived: false } }, select: { projectRole: true, project: { select: publicProjectSelect } }, orderBy: { projectId: "asc" } });
    return json({ projects: memberships.map(({ project, projectRole }) => ({ ...project, projectRole })) });
  } catch (error) { return failure(error); }
}
