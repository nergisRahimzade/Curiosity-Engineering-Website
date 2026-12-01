// W3D2-BE: Officers list project members and add existing club accounts.
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { readBody, failure, missing } from "@/lib/project-api";
import { ids, json, memberSchema, memberSelect, withProject } from "@/lib/project-management";
export async function GET(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const parsed = ids(await params);
  if (parsed.response) return parsed.response;
  try {
    const project = await prisma.project.findFirst({ where: { id: parsed.id, archived: false }, select: { members: { select: memberSelect, orderBy: { userId: "asc" } } } });
    return project ? json({ members: project.members }) : missing();
  } catch (error) { return failure(error); }
}
export async function POST(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const parsed = ids(await params);
  if (parsed.response) return parsed.response;
  const body = await readBody(request, memberSchema);
  if (body.response) return body.response;
  try {
    return await withProject(parsed.id, async (tx) => {
      const user = await tx.user.findUnique({ where: { id: body.data.userId }, select: { id: true } });
      if (!user) return json({ error: "User not found." }, 404);
      const member = await tx.projectMember.create({ data: { projectId: parsed.id, userId: user.id, projectRole: "member" }, select: memberSelect });
      return json({ member }, 201);
    });
  } catch (error) {
    if (error?.code === "P2002") return json({ error: "User is already a member of this project." }, 409);
    if (error?.code === "P2003") return json({ error: "Project or user no longer exists." }, 404);
    return failure(error);
  }
}
