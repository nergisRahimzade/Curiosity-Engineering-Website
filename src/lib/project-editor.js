// W3D2-FE: Protected project reads for /dashboard and /projects/[id]/overview.
//
// SERVER ONLY: it loads Prisma (through db.js and permissions.js). Never
// import it into a "use client" file.
//
// Every read asks the W2D5-BE permission helpers who is asking BEFORE it
// touches private data. The helpers read the role and project membership from
// the database on every call, never from the login token.
//
// Nothing here is cached ("use cache" would share one user's result with
// everyone). Each call reads the cookie and the database for this request only.
//
// Known duplication (agreed with Coby, W3D2-FE): the two queries below repeat
// the queries in the W3D2-BE endpoints they stand in for, so the pages don't
// have to call their own API over HTTP:
//   getProjectsILead()       ↔ GET /api/me/projects (src/app/api/me/projects/route.js)
//   getProjectForEditing(id) ↔ GET /api/projects/[id]/overview (…/overview/route.js)
// They share the same selects (publicProjectSelect, overviewSelect) and the
// same "archived: false" rule. If either endpoint's query changes, change the
// matching function here too, or move both into one shared function.
// Writes never happen here: the forms send them to the API routes.

import { prisma } from "@/lib/db";
import { requireOfficerOrLead, requireUser } from "@/lib/permissions";
import { overviewSelect } from "@/lib/project-management";
import { publicProjectSelect, toProject } from "@/lib/projects";

// The helpers answer with a ready Response. Pages need the status instead:
// 401 → log in, 403 → "you can't edit this". A 500 (database down, missing
// JWT_SECRET) throws, so the route's error.js shows "couldn't load" and a
// failure never looks like "no projects" or "not allowed".
// (W4D2-FE: exported so member-tasks.js answers the same way.)
export function refusal(response) {
  if (response.status === 401 || response.status === 403) {
    return { status: response.status };
  }
  throw new Error("Permission check failed");
}

// Public fields formatted like the public pages, plus whether the project
// is published. isPublic is shown to leads and officers only.
function toEditorProject(row) {
  return { ...toProject(row), isPublic: row.isPublic };
}

// Projects the signed-in user leads, newest id first. Only real "lead"
// memberships count: being an officer alone adds nothing here.
// Returns { user, projects } or { status: 401 }.
export async function getProjectsILead() {
  const auth = await requireUser();
  if (auth.response) return refusal(auth.response);

  const memberships = await prisma.projectMember.findMany({
    where: { userId: auth.user.id, projectRole: "lead", project: { archived: false } },
    select: { project: { select: { ...publicProjectSelect, isPublic: true } } },
    orderBy: { projectId: "desc" },
  });

  return {
    // W4D2-FE: the id lets the dashboard load this user's tasks and projects.
    user: { id: auth.user.id, name: auth.user.name },
    projects: memberships.map(({ project }) => toEditorProject(project)),
  };
}

// One project and its private overview, for its lead or an officer. Private
// (unpublished) projects are included on purpose: a lead may need to edit
// one before it's published. Pass a number id from parseProjectId().
// Returns { project, hasOverview, overview } or { status: 401 | 403 | 404 }.
// A non-officer gets 403 for a project that doesn't exist too (the helper
// checks membership first), so nobody can probe which ids exist.
export async function getProjectForEditing(id) {
  const auth = await requireOfficerOrLead(id);
  if (auth.response) return refusal(auth.response);

  const row = await prisma.project.findFirst({
    where: { id, archived: false },
    select: { ...publicProjectSelect, isPublic: true, overview: { select: overviewSelect } },
  });
  if (!row) return { status: 404 };

  const { overview, ...project } = row;
  return {
    project: toEditorProject(project),
    // The overview row doesn't exist until the first save. The page says so,
    // and the form starts with empty fields.
    hasOverview: Boolean(overview),
    overview: {
      goals: overview?.goals ?? "",
      plan: overview?.plan ?? "",
      budgetNotes: overview?.budgetNotes ?? "",
      risks: overview?.risks ?? "",
    },
  };
}
