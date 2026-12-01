// W3D2-BE: Validation and response helpers for private project management.
import { z } from "zod";
import { prisma } from "@/lib/db";
import { parseProjectId } from "@/lib/projects";
import { invalid, missing } from "@/lib/project-api";
export const memberSchema = z.object({ userId: z.number().int().min(1).max(2147483647) }).strict();
export const roleSchema = z.object({ projectRole: z.enum(["member", "lead"]) }).strict();
const text = z.string().trim().max(10000).nullable().optional();
export const overviewSchema = z.object({ goals: text, plan: text, budgetNotes: text, risks: text }).strict()
  .refine((data) => Object.keys(data).length > 0, "Send at least one overview field.");
export const overviewSelect = { projectId: true, goals: true, plan: true, budgetNotes: true, risks: true };
export const memberSelect = { projectId: true, userId: true, projectRole: true, user: { select: { id: true, name: true } } };
export function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
export function ids(params) {
  const id = parseProjectId(params.id);
  const userId = params.userId === undefined ? undefined : parseProjectId(params.userId);
  return !id || (params.userId !== undefined && !userId)
    ? { response: invalid([{ path: ["id"], message: "Use positive integer IDs up to 2147483647." }]) }
    : { id, userId };
}
// Serialize membership/overview writes with project edits and archive changes.
export async function withProject(id, work) {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw`SELECT id, archived FROM projects WHERE id = ${id} FOR UPDATE`;
    if (!rows.length || rows[0].archived) return missing();
    return work(tx);
  });
}
