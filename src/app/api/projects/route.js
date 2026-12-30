// W3D1-BE: Public project list and officer-only creation.
// Backend 5: officers can list archived projects, to find one to bring back.
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { getPublicProjects, managedProjectSelect, publicProjectSelect, toManagedProject, toProject } from "@/lib/projects";
import { createProjectSchema, projectDatesSchema, readBody, databaseData, invalid, failure } from "@/lib/project-api";

// GET /api/projects: everyone, published projects only.
// GET /api/projects?archived=1: officers only, archived projects only. Every other
// page and route hides those, so this is where an officer finds their ids.
export async function GET(request) {
  await connection();
  if (new URL(request.url).searchParams.get("archived") === "1") return listArchived();
  try {
    return Response.json({ projects: await getPublicProjects() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}

async function listArchived() {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  try {
    const rows = await prisma.project.findMany({ where: { archived: true }, select: managedProjectSelect, orderBy: { id: "desc" } });
    return Response.json({ projects: rows.map(toManagedProject) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}

export async function POST(request) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const body = await readBody(request, createProjectSchema);
  if (body.response) return body.response;
  const dates = projectDatesSchema.safeParse({ startDate: body.data.startDate ?? null, endDate: body.data.endDate ?? null });
  if (!dates.success) return invalid(dates.error.issues);
  try {
    const row = await prisma.project.create({ data: databaseData(body.data), select: publicProjectSelect });
    // fix/project-api-responses: same shape as GET (toProject), so the reply never
    // carries the private storage address of a photo or a date with a time on it.
    return Response.json({ project: toProject(row) }, { status: 201 });
  } catch (error) { return failure(error); }
}
