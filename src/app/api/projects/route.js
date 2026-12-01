// W3D1-BE: Public project list and officer-only creation.
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { getPublicProjects, publicProjectSelect } from "@/lib/projects";
import { createProjectSchema, projectDatesSchema, readBody, databaseData, invalid, failure } from "@/lib/project-api";

export async function GET() {
  await connection();
  try {
    return Response.json({ projects: await getPublicProjects() }, { headers: { "Cache-Control": "no-store" } });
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
    const project = await prisma.project.create({ data: databaseData(body.data), select: publicProjectSelect });
    return Response.json({ project }, { status: 201 });
  } catch (error) { return failure(error); }
}
