// W3D3-BE: Activity validation and shared request-time public reads.
// W3D5-FE: Keep the existing API exports while forms import only the rules.
export { activitySchema, activityUpdateSchema } from "@/lib/activity-validation";
import { connection } from "next/server";
import { prisma, databaseUrlMissing } from "@/lib/db";
export const activitySelect = { id: true, title: true, description: true, date: true, imageUrl: true };
// fix/activity-error-messages: the activities routes' own 400 answer. Without it,
// readBody() falls back to the projects one and an officer's activity form shows
// "Invalid project details.". Passed to readBody() like events' invalidEvent.
export function invalidActivity(issues) {
  return Response.json({ error: "Invalid activity details.", errors: issues }, { status: 400, headers: { "Cache-Control": "no-store" } });
}
export const badActivityId = () => invalidActivity([{ path: ["id"], message: "Invalid activity ID." }]);
// Same reason for the 500 answer: the projects one says "Unable to load or save projects.".
export function activityFailure(error) {
  // Log only the code/name: full errors can contain queries.
  console.error("Activities API failed:", error?.code ?? error?.name);
  return Response.json({ error: "Unable to load or save activities. Please try again later." }, { status: 500, headers: { "Cache-Control": "no-store" } });
}
export function toActivity(row) { return { ...row, date: row.date.toISOString().slice(0,10), imageUrl: row.imageUrl ? `/api/activities/${row.id}/image` : null }; }
export async function getActivities(id) {
  await connection();
  if (databaseUrlMissing("activities")) throw new Error("Database unavailable");
  if (id !== undefined) { const row = await prisma.activity.findUnique({ where: { id }, select: activitySelect }); return row ? toActivity(row) : null; }
  return (await prisma.activity.findMany({ select: activitySelect, orderBy: [{ date: "desc" }, { id: "desc" }] })).map(toActivity);
}
