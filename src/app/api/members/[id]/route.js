// W5D1-BE: Promote or demote one account (club role: member / officer).
// Officers only, re-checked in the database inside the save.
import { requireOfficer } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import { readBody } from "@/lib/project-api";
import { changeClubRole, clubRoleSchema, invalidMember, memberFailure } from "@/lib/members";

// PATCH /api/members/[id]  { role: "member" | "officer" } → 200 { member }.
// 409 when it would remove the last officer.
export async function PATCH(request, { params }) {
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = parseId((await params).id);
  if (!id) return invalidMember([{ path: ["id"], message: "Use a positive whole-number member ID." }]);
  const body = await readBody(request, clubRoleSchema, invalidMember);
  if (body.response) return body.response;
  try {
    return await changeClubRole(auth.user.id, id, body.data.role);
  } catch (error) { return memberFailure(error); }
}
