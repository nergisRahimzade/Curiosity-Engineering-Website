// W5D1-FE: The data behind /officer/members. SERVER ONLY.
//
// The officer check is real: it asks the database who this person is right now,
// like the other officer pages. The list itself is SAMPLE DATA until W5D4-BE;
// sample-members.js explains how to swap it.
import { requireOfficer } from "@/lib/permissions";
import { getSampleMembers } from "@/lib/sample-members";

// Returns { status: 401 | 403 }, or
// { members: [{ id, name, email, role }],
//   projects: [{ id, title, people: [{ userId, projectRole }] }] }.
export async function getOfficerMembers() {
  const auth = await requireOfficer();
  if (auth.response) {
    if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
    throw new Error("Officer permission check failed");
  }
  return getSampleMembers();
}
