// W5D1-BE: Members and roles API (architecture, "Role rules": only an officer
// promotes or demotes). SERVER ONLY. Shared by /api/members and the
// /officer/members page (getOfficerMembers in officer-members.js), so both
// return exactly the same shape.
//
// Project leads are NOT set here: PATCH /api/projects/[id]/members/[userId]
// (W3D2-BE) already does that, and a project role never changes the club role.
import { z } from "zod";
import { prisma } from "@/lib/db";
import { recheckOfficer } from "@/lib/permissions";

// Body of PATCH /api/members/[id]. strict(): an unknown field is a mistake, not ignored.
export const clubRoleSchema = z.object({ role: z.enum(["member", "officer"]) }).strict();

// Only what the page shows. Never the password hash.
const memberSelect = { id: true, name: true, email: true, role: true };

const LAST_OFFICER = "The club needs at least one officer. Make someone else an officer first.";

// Every members reply is private and changes often, so it must never be cached.
export function respond(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export function invalidMember(issues) {
  return respond({ error: "Invalid member details.", errors: issues }, 400);
}

export function memberFailure(error) {
  // Log only the code/name: full errors can contain queries and emails.
  console.error("Members API failed:", error?.code ?? error?.name);
  return respond({ error: "Unable to load or save members. Please try again later." }, 500);
}

// { members: [{ id, name, email, role }],
//   projects: [{ id, title, people: [{ userId, projectRole }] }] }
// Archived projects are left out, as everywhere else (W3D1).
export async function listMembersAndProjects() {
  const [members, projects] = await Promise.all([
    prisma.user.findMany({ select: memberSelect, orderBy: [{ name: "asc" }, { id: "asc" }] }),
    prisma.project.findMany({
      where: { archived: false },
      select: {
        id: true,
        title: true,
        members: { select: { userId: true, projectRole: true }, orderBy: { userId: "asc" } },
      },
      orderBy: [{ title: "asc" }, { id: "asc" }],
    }),
  ]);
  return { members, projects: projects.map(({ id, title, members: people }) => ({ id, title, people })) };
}

// Change one account's club role. Returns a Response (200, 401, 403, 404 or 409).
export async function changeClubRole(officerId, userId, role) {
  return prisma.$transaction(async (tx) => {
    // Lock every officer row first. Without this, two officers demoting each
    // other at the same moment could both see "2 officers" and both succeed,
    // leaving the club with none. The second request waits here instead.
    await tx.$queryRaw`SELECT id FROM users WHERE role = 'officer' FOR UPDATE`;

    // A role change is a sensitive action: ask the database again, now that we
    // hold the lock, whether the person asking is still an officer.
    const notOfficer = await recheckOfficer(tx, officerId);
    if (notOfficer) return notOfficer;

    const target = await tx.user.findUnique({ where: { id: userId }, select: memberSelect });
    if (!target) return respond({ error: "Member not found." }, 404);
    // Already that role: nothing to save, answer like a save so the page is simple.
    if (target.role === role) return respond({ member: target });

    // Demoting: refuse if this is the last officer (Nergis, Dec 21, 2026).
    // This also covers an only officer demoting themselves.
    if (role === "member" && (await tx.user.count({ where: { role: "officer" } })) <= 1) {
      return respond({ error: LAST_OFFICER }, 409);
    }

    const member = await tx.user.update({ where: { id: userId }, data: { role }, select: memberSelect });
    return respond({ member });
  });
}
