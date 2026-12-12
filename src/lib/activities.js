// W3D3-BE: Activity validation and shared request-time public reads.
// W3D5-FE: Keep the existing API exports while forms import only the rules.
export { activitySchema, activityUpdateSchema } from "@/lib/activity-validation";
import { connection } from "next/server";
import { prisma, databaseUrlMissing } from "@/lib/db";
export const activitySelect = { id: true, title: true, description: true, date: true, imageUrl: true };
export function toActivity(row) { return { ...row, date: row.date.toISOString().slice(0,10), imageUrl: row.imageUrl ? `/api/activities/${row.id}/image` : null }; }
export async function getActivities(id) {
  await connection();
  if (databaseUrlMissing("activities")) throw new Error("Database unavailable");
  if (id !== undefined) { const row = await prisma.activity.findUnique({ where: { id }, select: activitySelect }); return row ? toActivity(row) : null; }
  return (await prisma.activity.findMany({ select: activitySelect, orderBy: [{ date: "desc" }, { id: "desc" }] })).map(toActivity);
}
