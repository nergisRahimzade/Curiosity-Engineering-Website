// W3D1-BE: Shared project request validation and safe API errors.
import { z } from "zod";
import { isSiteImagePath } from "./project-images.js";

const date = z.iso.date().nullable();
const fields = z.object({
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(10000),
  status: z.string().trim().min(1).max(100),
  imageUrl: z.string().max(2048).refine(isSiteImagePath, "Use a site-relative image path.").nullable().optional(),
  startDate: date.optional(),
  endDate: date.optional(),
}).strict();

// A new project always starts private and active, so creating one takes no flags.
export const createProjectSchema = fields;
// Backend 5: edits may also publish (isPublic) or archive a project. Only officers
// may send these two (Nergis, Dec 24, 2026); the PATCH route checks that.
export const updateProjectSchema = fields.partial().extend({
  isPublic: z.boolean().optional(),
  archived: z.boolean().optional(),
}).refine(
  (value) => Object.keys(value).length > 0, "Send at least one project field.",
);
export const projectDatesSchema = z.object({ startDate: date, endDate: date }).refine(
  ({ startDate, endDate }) => !startDate || !endDate || endDate >= startDate,
  { message: "End date must be on or after start date.", path: ["endDate"] },
);

export function invalid(issues) {
  return Response.json({ error: "Invalid project details.", errors: issues }, { status: 400 });
}
export function missing() {
  return Response.json({ error: "Project not found." }, { status: 404 });
}
export function failure(error) {
  console.error("Projects API failed:", error?.code ?? error?.name);
  return Response.json({ error: "Unable to load or save projects. Please try again later." }, { status: 500 });
}
// W3D4-BE: other APIs pass their own onInvalid, so a bad event body doesn't
// answer "Invalid project details.". Projects keep the default.
export async function readBody(request, schema, onInvalid = invalid) {
  let body;
  try { body = await request.json(); } catch {
    return { response: Response.json({ error: "Send a valid JSON body." }, { status: 400 }) };
  }
  const result = schema.safeParse(body);
  return result.success ? { data: result.data } : { response: onInvalid(result.error.issues) };
}
export function databaseData(data) {
  const result = { ...data };
  for (const key of ["startDate", "endDate"]) {
    if (key in result) result[key] = result[key] ? new Date(`${result[key]}T00:00:00.000Z`) : null;
  }
  return result;
}
