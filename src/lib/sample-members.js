// W5D1-FE: SAMPLE DATA for /officer/members. Nothing here is real or saved.
//
// The members and roles API is planned for W5D4-BE, so everything that page
// needs from the backend is faked in this one file. To connect the real thing:
//   1. getSampleMembers() → read users and projects with Prisma inside
//      getOfficerMembers() (officer-members.js), returning the same shape.
//   2. saveClubRole()     → call the new members and roles API (W5D4-BE).
//   3. saveProjectRole()  → PATCH /api/projects/[id]/members/[userId] with
//      { projectRole }. This route already exists (W3D2-BE). It isn't called yet
//      because the made-up ids below could match real people in the database.
//   4. Delete this file and the "Sample data" notice on the page.

const members = [
  { id: 1, name: "Avery Sample", email: "avery@example.com", role: "officer" },
  { id: 2, name: "Blake Sample", email: "blake@example.com", role: "officer" },
  { id: 3, name: "Casey Sample", email: "casey@example.com", role: "member" },
  { id: 4, name: "Devon Sample", email: "devon@example.com", role: "member" },
  { id: 5, name: "Emery Sample", email: "emery@example.com", role: "member" },
  { id: 6, name: "Finley Sample", email: "finley@example.com", role: "member" },
];

// projectRole is separate from the club role above: a lead can be a member or an officer.
const projects = [
  { id: 1, title: "Line-Following Robot (sample)", people: [
    { userId: 3, projectRole: "lead" }, { userId: 4, projectRole: "member" }, { userId: 1, projectRole: "member" },
  ] },
  { id: 2, title: "Campus Weather Station (sample)", people: [
    { userId: 2, projectRole: "lead" }, { userId: 5, projectRole: "member" },
  ] },
  { id: 3, title: "Solar Phone Charger (sample)", people: [] },
];

export function getSampleMembers() {
  return { members, projects };
}

// A short wait, so "Saving…" can be seen like with a real request.
const wait = () => new Promise((resolve) => setTimeout(resolve, 400));

// Both saves answer with an HTTP-style status, so the page already handles
// refusals the way it will with the real API.
export async function saveClubRole({ userId, role, members: current }) {
  await wait();
  // Without any officer, nobody could manage the site or promote someone again.
  const otherOfficers = current.filter((m) => m.role === "officer" && m.id !== userId);
  if (role !== "officer" && otherOfficers.length === 0) return { status: 409 };
  return { status: 200 };
}

export async function saveProjectRole() {
  await wait();
  return { status: 200 };
}
