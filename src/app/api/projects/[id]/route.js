// W3D1-BE: Public detail and officer/project-lead edits.
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { requireOfficerOrLead } from "@/lib/permissions";
import { getPublicProject, parseProjectId, publicProjectSelect, toProject } from "@/lib/projects";
import { updateProjectSchema, projectDatesSchema, readBody, databaseData, invalid, missing, failure } from "@/lib/project-api";

const badId = () => invalid([{ path: ["id"], message: "Use a positive integer project ID up to 2147483647." }]);

export async function GET(request, { params }) {
  await connection();
  const id = parseProjectId((await params).id);
  if (!id) return badId();
  try {
    const project = await getPublicProject(id);
    return project ? Response.json({ project }, { headers: { "Cache-Control": "no-store" } }) : missing();
  } catch (error) { return failure(error); }
}

export async function PATCH(request, { params }) {
  const id = parseProjectId((await params).id);
  if (!id) return badId();
  const auth = await requireOfficerOrLead(id);
  if (auth.response) return auth.response;
  const body = await readBody(request, updateProjectSchema);
  if (body.response) return body.response;
  try {
    // Serialize competing edits so date validation uses the row being updated.
    return await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw`SELECT id FROM projects WHERE id = ${id} FOR UPDATE`;
      if (!rows.length) return missing();
      const current = await tx.project.findUnique({ where: { id } });
      if (current.archived) return missing();
      const merged = { ...current, ...databaseData(body.data) };
      const dates = projectDatesSchema.safeParse({
        startDate: merged.startDate?.toISOString().slice(0, 10) ?? null,
        endDate: merged.endDate?.toISOString().slice(0, 10) ?? null,
      });
      if (!dates.success) return invalid(dates.error.issues);
      const row = await tx.project.update({ where: { id }, data: databaseData(body.data), select: publicProjectSelect });
      // fix/project-api-responses: the same shape as GET, through toProject().
      return Response.json({ project: toProject(row) });
    });
  } catch (error) { return failure(error); }
}
