// W3D2-BE: Private project editor data and overview saves for officers/leads.
import { prisma } from "@/lib/db";
import { requireOfficerOrLead } from "@/lib/permissions";
import { publicProjectSelect, toProject } from "@/lib/projects";
import { readBody, failure, missing } from "@/lib/project-api";
import { ids, json, overviewSchema, overviewSelect, withProject } from "@/lib/project-management";
export async function GET(request, { params }) {
  const parsed = ids(await params);
  if (parsed.response) return parsed.response;
  const auth = await requireOfficerOrLead(parsed.id);
  if (auth.response) return auth.response;
  try {
    const row = await prisma.project.findFirst({ where: { id: parsed.id, archived: false }, select: { ...publicProjectSelect, isPublic: true, overview: { select: overviewSelect } } });
    if (!row) return missing();
    const { overview, ...project } = row;
    // fix/project-api-responses: toProject() like every other project reply; isPublic is for leads/officers.
    return json({ project: { ...toProject(project), isPublic: project.isPublic }, overview });
  } catch (error) { return failure(error); }
}
export async function PATCH(request, { params }) {
  const parsed = ids(await params);
  if (parsed.response) return parsed.response;
  const auth = await requireOfficerOrLead(parsed.id);
  if (auth.response) return auth.response;
  const body = await readBody(request, overviewSchema);
  if (body.response) return body.response;
  try {
    return await withProject(parsed.id, async (tx) => {
      // Recheck inside the project lock so a simultaneous lead removal wins safely.
      const user = await tx.user.findUnique({ where: { id: auth.user.id }, select: { role: true } });
      const membership = await tx.projectMember.findUnique({ where: { projectId_userId: { projectId: parsed.id, userId: auth.user.id } }, select: { projectRole: true } });
      if (!user) return json({ error: "Not logged in." }, 401);
      if (user.role !== "officer" && membership?.projectRole !== "lead") return json({ error: "Only officers or this project's lead can do this." }, 403);
      const overview = await tx.projectOverview.upsert({ where: { projectId: parsed.id }, create: { projectId: parsed.id, ...body.data }, update: body.data, select: overviewSelect });
      return json({ overview });
    });
  } catch (error) { return failure(error); }
}
