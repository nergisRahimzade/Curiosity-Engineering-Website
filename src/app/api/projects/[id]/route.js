// W3D1-BE: Public detail and officer/project-lead edits.
// Backend 5: officers also publish, unpublish, archive and un-archive here.
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { recheckOfficer, requireOfficerOrLead } from "@/lib/permissions";
import { getPublicProject, managedProjectSelect, parseProjectId, toManagedProject } from "@/lib/projects";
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

// PATCH /api/projects/[id]: officers, or the project's lead. Any project fields.
// Officers only: { isPublic: true | false } and { archived: true | false }.
// → 200 { project }, with isPublic and archived.
export async function PATCH(request, { params }) {
  const id = parseProjectId((await params).id);
  if (!id) return badId();
  const auth = await requireOfficerOrLead(id);
  if (auth.response) return auth.response;
  const body = await readBody(request, updateProjectSchema);
  if (body.response) return body.response;
  // A lead edits the project's details, but doesn't decide what the public sees.
  const changesVisibility = body.data.isPublic !== undefined || body.data.archived !== undefined;
  if (changesVisibility && auth.user.role !== "officer") {
    return Response.json({ error: "Only officers can publish or archive a project." }, { status: 403 });
  }
  try {
    // Serialize competing edits so date validation uses the row being updated.
    return await prisma.$transaction(async (tx) => {
      if (changesVisibility) {
        const denied = await recheckOfficer(tx, auth.user.id);
        if (denied) return denied;
      }
      const rows = await tx.$queryRaw`SELECT id FROM projects WHERE id = ${id} FOR UPDATE`;
      if (!rows.length) return missing();
      const current = await tx.project.findUnique({ where: { id } });
      // An archived project can't be edited until an officer brings it back, so
      // the only way in is a request that sets `archived` (checked above).
      if (current.archived && body.data.archived === undefined) return missing();
      const merged = { ...current, ...databaseData(body.data) };
      const dates = projectDatesSchema.safeParse({
        startDate: merged.startDate?.toISOString().slice(0, 10) ?? null,
        endDate: merged.endDate?.toISOString().slice(0, 10) ?? null,
      });
      if (!dates.success) return invalid(dates.error.issues);
      const row = await tx.project.update({ where: { id }, data: databaseData(body.data), select: managedProjectSelect });
      // The same shape as GET, plus the two flags for the officer's form.
      return Response.json({ project: toManagedProject(row) }, { headers: { "Cache-Control": "no-store" } });
    });
  } catch (error) { return failure(error); }
}
