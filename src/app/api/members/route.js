// W5D1-BE: Everyone with an account, plus who is on each active project.
// Officers only (architecture, "users": officers see all).
import { requireOfficer } from "@/lib/permissions";
import { listMembersAndProjects, memberFailure, respond } from "@/lib/members";

// GET /api/members → 200 { members, projects }. Members by name, projects by title.
export async function GET() {
  // requireOfficer reads the role from the database, not the token.
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  try {
    return respond(await listMembersAndProjects());
  } catch (error) { return memberFailure(error); }
}
