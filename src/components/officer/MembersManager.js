// W5D1-FE: The interactive part of /officer/members: the member list with club
// roles, and the people on one project with their project roles.
//
// The two saves come from sample-members.js for now, so nothing is really saved.
"use client";

import { useState } from "react";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import Table from "@/components/Table";
import { saveClubRole, saveProjectRole } from "@/lib/sample-members";

const CLUB_ROLES = { member: "Member", officer: "Officer" };
const PROJECT_ROLES = { member: "Member", lead: "Lead" };

// What a refused save means for the officer.
function problemText(status) {
  if (status === 401) return "You're logged out. Log in again, then try again.";
  if (status === 403) return "You no longer have officer access, so this wasn't saved.";
  if (status === 404) return "This person or project no longer exists. Reload the page.";
  if (status === 409) return "The club needs at least one officer. Promote someone else first.";
  return "This couldn't be saved. Please try again.";
}

// Runs one save and turns every outcome, including no network, into a status.
async function statusOf(save) {
  try {
    return (await save()).status;
  } catch {
    return 0;
  }
}

export default function MembersManager({ initialMembers, initialProjects }) {
  const [members, setMembers] = useState(initialMembers);
  return (
    <>
      <ClubRoles members={members} setMembers={setMembers} />
      <ProjectLeads members={members} initialProjects={initialProjects} />
    </>
  );
}

function ClubRoles({ members, setMembers }) {
  // The change waiting for a yes in the dialog: { person, role }, or null.
  const [pending, setPending] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { id, error, text }

  async function confirm() {
    const { person, role } = pending;
    setSaving(true);
    const status = await statusOf(() => saveClubRole({ userId: person.id, role, members }));
    setSaving(false);
    setPending(null);
    if (status === 200) {
      setMembers((list) => list.map((m) => (m.id === person.id ? { ...m, role } : m)));
      setMessage({ id: person.id, error: false, text: "Saved." });
    } else {
      // The dropdown stays on the saved role, because its value comes from the list.
      setMessage({ id: person.id, error: true, text: problemText(status) });
    }
  }

  const officers = members.filter((m) => m.role === "officer").length;
  const promoting = pending?.role === "officer";

  return (
    <section aria-labelledby="club-roles-heading" className="mt-12">
      <h2 id="club-roles-heading" className="text-xl font-semibold tracking-tight">Club members</h2>
      <p className="mt-2 text-sm text-muted">{members.length} accounts, {officers} with officer access.</p>
      <Table
        caption="Club members and roles"
        hideCaption
        className="mt-6"
        rows={members}
        rowHeader="name"
        empty="There are no club accounts yet."
        columns={[
          { key: "name", header: "Name" },
          { key: "email", header: "Email" },
          {
            key: "role", header: "Club role",
            render: (person) => (
              <RoleSelect
                label={`Club role for ${person.name}`}
                options={CLUB_ROLES}
                value={person.role}
                onPick={(role) => { setMessage(null); setPending({ person, role }); }}
                message={message?.id === person.id ? message : null}
              />
            ),
          },
        ]}
      />
      {/* Officer access opens every officer page, so a slip on a dropdown shouldn't grant it. */}
      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title={promoting ? "Make this person an officer?" : "Remove officer access?"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)} disabled={saving}>Cancel</Button>
            <Button onClick={confirm} disabled={saving}>
              {saving ? "Saving…" : promoting ? "Make officer" : "Remove access"}
            </Button>
          </>
        }
      >
        {pending && (promoting
          ? <p>{pending.person.name} will be able to manage members, projects, events and expenses.</p>
          : <p>{pending.person.name} will become a regular member and lose access to the officer pages. Their project roles stay the same.</p>)}
      </Modal>
    </section>
  );
}

function ProjectLeads({ members, initialProjects }) {
  const [projects, setProjects] = useState(initialProjects);
  const [projectId, setProjectId] = useState(initialProjects[0]?.id);
  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState(null); // { id, error, text }

  const project = projects.find((p) => p.id === projectId);
  // Names come from the member list, so they're only stored in one place.
  const people = (project?.people ?? []).map((p) => ({
    ...p, name: members.find((m) => m.id === p.userId)?.name ?? "Unknown member",
  }));
  const leads = people.filter((p) => p.projectRole === "lead").map((p) => p.name);

  async function change(userId, projectRole) {
    if (savingId !== null) return; // one save at a time
    setSavingId(userId);
    setMessage(null);
    const status = await statusOf(() => saveProjectRole({ projectId, userId, projectRole }));
    setSavingId(null);
    if (status !== 200) {
      setMessage({ id: userId, error: true, text: problemText(status) });
      return;
    }
    setProjects((list) => list.map((p) => (p.id !== projectId ? p : {
      ...p, people: p.people.map((row) => (row.userId === userId ? { ...row, projectRole } : row)),
    })));
    setMessage({ id: userId, error: false, text: "Saved." });
  }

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
            value={projectId}
            // Switching mid-save would show the result on the wrong project.
            disabled={savingId !== null}
            onChange={(event) => { setProjectId(Number(event.target.value)); setMessage(null); }}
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
                    saving={savingId === person.userId}
                    message={message?.id === person.userId ? message : null}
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
function RoleSelect({ label, options, value, onPick, saving = false, message }) {
  return (
    <div className="min-w-40">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onPick(event.target.value)}
        className="h-11 w-full rounded-md border border-line bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      {/* role="status" announces the result without moving focus. */}
      <p role="status" className={`mt-1 text-xs ${message?.error ? "text-danger" : "text-success"}`}>
        {saving ? "Saving…" : message?.text}
      </p>
    </div>
  );
}
