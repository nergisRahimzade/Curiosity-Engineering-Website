// W3D2-BE: Only officers change project roles; multiple leads are allowed.
import { requireOfficer } from "@/lib/permissions";
import { readBody, failure } from "@/lib/project-api";
import { ids, json, roleSchema, memberSelect, withProject } from "@/lib/project-management";
export async function PATCH(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const parsed = ids(await params);
  if (parsed.response) return parsed.response;
  const body = await readBody(request, roleSchema);
  if (body.response) return body.response;
  try {
    return await withProject(parsed.id, async (tx) => {
      // Changing project_role never changes the account's club-wide role.
      const member = await tx.projectMember.update({ where: { projectId_userId: { projectId: parsed.id, userId: parsed.userId } }, data: body.data, select: memberSelect });
      return json({ member });
    });
  } catch (error) {
    if (error?.code === "P2025") return json({ error: "Project membership not found." }, 404);
    return failure(error);
  }
}
