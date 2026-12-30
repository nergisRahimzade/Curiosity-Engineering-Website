// W5D1-FE: The interactive part of /officer/members: the member list with club
// roles, and the people on one project with their project roles.
//
// Club roles save through PATCH /api/members/[id] (W5D1-BE), project roles
// through PATCH /api/projects/[id]/members/[userId] (W3D2-BE). Both APIs check
// again that the person asking is an officer.
// Frontend 3: the "Add someone to a project" form (AddToProject.js) sits between
// the two sections, and the person it adds appears in "Project leads" at once.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import FormField, { rowSelectClass } from "@/components/FormField";
import Modal from "@/components/Modal";
import AddToProject from "@/components/officer/AddToProject";
import useOnLeave from "@/components/officer/useOnLeave";
import useServerList from "@/components/officer/useServerList";
import Table from "@/components/Table";
import { sendJson } from "@/lib/send-json";
import { refreshSession } from "@/lib/session";

const CLUB_ROLES = { member: "Member", officer: "Officer" };
const PROJECT_ROLES = { member: "Member", lead: "Lead" };

// What a refused save means for the officer.
function problemText(status) {
  if (status === 401) return "You're logged out. Log in again, then try again.";
  if (status === 403) return "You no longer have officer access, so this wasn't saved.";
  if (status === 404) return "This person or project no longer exists. Reload the page.";
  if (status === 409) return "The club needs at least one officer. Promote someone else first.";
  // 0 = no reply. The save may have worked, so don't claim that it didn't.
  if (status === 0) return "The server didn't answer. Reload the page to check what was saved.";
  return "This couldn't be saved. Please try again.";
}

export default function MembersManager({ viewerId, members: serverMembers, projects: serverProjects }) {
  const [members, setMembers] = useServerList(serverMembers);
  const [projects, setProjects] = useServerList(serverProjects);
  // The project shown under "Project leads". It lives here so that adding
  // someone can switch that table to the project they were added to.
  const [chosenId, setChosenId] = useState(null);

  // Put a person on a project, or change their role there, in the page's list
  // (after the server has saved it), so nothing needs a reload.
  function onAdded(projectId, userId, projectRole) {
    setProjects((list) => list.map((p) => {
      if (p.id !== projectId) return p;
      const others = p.people.filter((row) => row.userId !== userId);
      return { ...p, people: [...others, { userId, projectRole }].sort((a, b) => a.userId - b.userId) };
    }));
    setChosenId(projectId);
  }

  return (
    <>
      <ClubRoles viewerId={viewerId} members={members} setMembers={setMembers} />
      <AddToProject members={members} projects={projects} onAdded={onAdded} />
      <ProjectLeads members={members} projects={projects} setProjects={setProjects} chosenId={chosenId} setChosenId={setChosenId} />
    </>
  );
}

function ClubRoles({ viewerId, members, setMembers }) {
  const router = useRouter();
  // The change waiting for a yes in the dialog: { person, role }, or null.
  const [pending, setPending] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState(null); // { id, error, text }
  useOnLeave(() => { setPending(null); setMessage(null); });

  async function confirm() {
    if (savingId !== null) return; // one save at a time
    const { person, role } = pending;
    setSavingId(person.id);
    const { status, data } = await sendJson(`/api/members/${person.id}`, "PATCH", { role });
    setSavingId(null);
    setPending(null);
    if (status !== 200 || !data?.member) {
      // The dropdown stays on the saved role, because its value comes from the list.
      setMessage({ id: person.id, error: true, text: problemText(status) });
      return;
    }
    // Show what the server stored, not what we asked for.
    setMembers((list) => list.map((m) => (m.id === person.id ? data.member : m)));
    setMessage({ id: person.id, error: false, text: "Saved." });
    if (person.id === viewerId) {
      // They changed their own access: update the navbar links, and let the
      // server decide again what this page may show them.
      refreshSession();
      router.refresh();
      // W6D1-FE: this list is about to disappear, and the dropdown that has focus with it.
      requestAnimationFrame(() => document.getElementById("main")?.focus());
    }
  }

  const officers = members.filter((m) => m.role === "officer").length;
  const promoting = pending?.role === "officer";
  const saving = savingId !== null;

  return (
    <section aria-labelledby="club-roles-heading" className="mt-12">
      <h2 id="club-roles-heading" className="text-xl font-semibold tracking-tight">Club members</h2>
      <p className="mt-2 text-sm text-muted">
        {members.length} {members.length === 1 ? "account" : "accounts"}, {officers} with officer access.
      </p>
      <Table
        caption="Club members and roles"
        hideCaption
        className="mt-6"
        rows={members}
        rowHeader="name"
        empty="There are no club accounts yet."
        columns={[
          { key: "name", header: "Name", render: (person) => (person.id === viewerId ? `${person.name} (you)` : person.name) },
          { key: "email", header: "Email", render: (person) => <Email address={person.email} /> },
          {
            key: "role", header: "Club role",
            render: (person) => (
              <RoleSelect
                label={`Club role for ${person.name}`}
                options={CLUB_ROLES}
                value={person.role}
                onPick={(role) => { setMessage(null); setPending({ person, role }); }}
                savingId={savingId}
                id={person.id}
                message={message}
              />
            ),
          },
        ]}
      />
      {/* Officer access opens every officer page, so a slip on a dropdown shouldn't grant it. */}
      <Modal
        open={pending !== null}
        // Esc or × close it. A save already sent still finishes, and its row says so.
        onClose={() => setPending(null)}
        title={promoting ? "Make this person an officer?" : "Remove officer access?"}
        footer={
          <>
            {/* aria-disabled, not disabled: that would drop keyboard focus out of the dialog. */}
            <Button variant="ghost" onClick={() => setPending(null)} aria-disabled={saving || undefined}>Cancel</Button>
            <Button onClick={confirm} aria-disabled={saving || undefined}>
              {saving ? "Saving…" : promoting ? "Make officer" : "Remove access"}
            </Button>
          </>
        }
      >
        {pending && <RoleChangeText person={pending.person} promoting={promoting} isViewer={pending.person.id === viewerId} />}
      </Modal>
    </section>
  );
}

// W6D3-FE: <wbr> lets a long address break at the "@" when it needs two lines,
// instead of in the middle of ".com". It adds nothing when copied.
function Email({ address }) {
  const domainStart = address.lastIndexOf("@") + 1;
  return <>{address.slice(0, domainStart)}<wbr />{address.slice(domainStart)}</>;
}

// What the change will do, said before it happens.
function RoleChangeText({ person, promoting, isViewer }) {
  if (promoting) {
    return (
      <>
        <p>{person.name} will be able to manage members, projects, events and expenses.</p>
        {/* proxy.js reads the role saved in their login cookie, which only a new login updates. */}
        <p className="mt-3 text-muted">If they&apos;re logged in now, they need to log out and in again to open the officer pages.</p>
      </>
    );
  }
  if (isViewer) {
    return <p>This is your own account. You will lose access to the officer pages straight away, and only another officer can give it back. Your project roles stay the same.</p>;
  }
  return <p>{person.name} will become a regular member and lose access to the officer pages. Their project roles stay the same.</p>;
}

function ProjectLeads({ members, projects, setProjects, chosenId, setChosenId }) {
  const [savingId, setSavingId] = useState(null);
  // { id, projectId, error, text }: the projectId keeps a result on its own
  // project if the table switches to another one (Frontend 3) meanwhile.
  const [message, setMessage] = useState(null);
  useOnLeave(() => setMessage(null));

  // Nothing chosen yet, or the chosen project was archived since: show the first one.
  const project = projects.find((p) => p.id === chosenId) ?? projects[0];
  // Names come from the member list, so they're only stored in one place.
  const people = (project?.people ?? []).map((p) => ({
    ...p, name: members.find((m) => m.id === p.userId)?.name ?? "Unknown member",
  }));
  const leads = people.filter((p) => p.projectRole === "lead").map((p) => p.name);

  async function change(userId, projectRole) {
    const projectId = project.id;
    setSavingId(userId);
    setMessage(null);
    const { status, data } = await sendJson(`/api/projects/${projectId}/members/${userId}`, "PATCH", { projectRole });
    setSavingId(null);
    if (status !== 200 || !data?.member) {
      setMessage({ id: userId, projectId, error: true, text: problemText(status) });
      return;
    }
    const saved = data.member.projectRole;
    setProjects((list) => list.map((p) => (p.id !== projectId ? p : {
      ...p, people: p.people.map((row) => (row.userId === userId ? { ...row, projectRole: saved } : row)),
    })));
    setMessage({ id: userId, projectId, error: false, text: "Saved." });
  }
  const shownMessage = message?.projectId === project?.id ? message : null;

  return (
    <section aria-labelledby="project-leads-heading" className="mt-16 border-t border-line pt-10">
      <h2 id="project-leads-heading" className="text-xl font-semibold tracking-tight">Project leads</h2>
      <p className="mt-2 max-w-prose text-sm text-muted">
        A lead can edit their project and its private overview. A project can have more than one lead.
      </p>
      {!project ? <p className="mt-6 text-sm text-muted">There are no active projects yet.</p> : (
        <>
          <FormField
            as="select" label="Project" name="project" className="mt-6 max-w-sm"
            value={project.id}
            // Switching mid-save would show the result on the wrong project.
            disabled={savingId !== null}
            onChange={(event) => { setChosenId(Number(event.target.value)); setMessage(null); }}
          >
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </FormField>
          <p aria-live="polite" className="mt-6 font-medium">
            {leads.length ? `Led by ${leads.join(", ")}` : "No lead yet"}
          </p>
          <Table
            caption={`People on ${project.title}`}
            hideCaption
            id="project-people"
            className="mt-4"
            rows={people}
            rowKey="userId"
            rowHeader="name"
            empty="Nobody is on this project yet."
            columns={[
              { key: "name", header: "Name" },
              {
                key: "projectRole", header: "Project role",
                render: (person) => (
                  <RoleSelect
                    label={`Project role for ${person.name}`}
                    options={PROJECT_ROLES}
                    value={person.projectRole}
                    onPick={(role) => change(person.userId, role)}
                    savingId={savingId}
                    id={person.userId}
                    message={shownMessage}
                  />
                ),
              },
            ]}
          />
        </>
      )}
    </section>
  );
}

// A role dropdown with its own "Saved." or error line. It always shows the saved
// role: the parent changes `value` only after a save works.
// savingId is the row being saved now, or null.
function RoleSelect({ id, label, options, value, onPick, savingId, message }) {
  const saving = savingId === id;
  const own = message?.id === id ? message : null;
  return (
    <div className="sm:min-w-40">
      <select
        aria-label={label}
        value={value}
        // One save at a time. The other rows are greyed out, so a choice there
        // can't be silently ignored. This row isn't: disabling it would drop
        // keyboard focus, so it only refuses a second change.
        disabled={savingId !== null && !saving}
        onChange={(event) => { if (!saving) onPick(event.target.value); }}
        className={rowSelectClass}
      >
        {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      {/* role="status" announces the result without moving focus. */}
      <p role="status" className={`mt-1 text-xs ${saving ? "text-muted" : own?.error ? "text-danger" : "text-success"}`}>
        {saving ? "Saving…" : own?.text}
      </p>
    </div>
  );
}
