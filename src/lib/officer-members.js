// W5D1-FE: The data behind /officer/members. SERVER ONLY (Prisma).
//
// Like the other officer pages: ask the database whether this person is an
// officer right now BEFORE reading anything. The list is the same one
// GET /api/members returns (W5D1-BE, members.js), read directly because this
// already runs on the server.
import { listMembersAndProjects } from "@/lib/members";
import { requireOfficer } from "@/lib/permissions";

// Returns { status: 401 | 403 }, or
// { viewerId, members: [{ id, name, email, role }],
//   projects: [{ id, title, people: [{ userId, projectRole }] }] }.
// viewerId is the officer looking at the page, who can also change their own role.
export async function getOfficerMembers() {
  const auth = await requireOfficer();
  if (auth.response) {
    if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
    throw new Error("Officer permission check failed");
  }
  return { viewerId: auth.user.id, ...(await listMembersAndProjects()) };
}
