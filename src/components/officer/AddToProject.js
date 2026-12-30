// Frontend 3: the "Add someone to a project" form on /officer/members.
// Choose a project, a club member and a project role.
//
// It saves through two APIs that already exist (W3D2-BE), and both check again
// on the server that the person asking is an officer:
//   1. POST /api/projects/[id]/members { userId } adds them as a "member".
//   2. For a lead, PATCH /api/projects/[id]/members/[userId] { projectRole: "lead" }.
// The POST can't set a role by itself, so a lead takes two requests. If the
// second one fails, the person IS on the project, and the message says so.
"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import useOnLeave from "@/components/officer/useOnLeave";
import { sendJson } from "@/lib/send-json";

const PROJECT_ROLES = { member: "Member", lead: "Lead" };

// Why adding someone failed, for the officer. 409 is handled by the caller,
// because it names the person and the project.
function addProblem(status) {
  if (status === 401) return "You're logged out. Log in again, then try again.";
  if (status === 403) return "You no longer have officer access, so nobody was added.";
  if (status === 404) return "This project was archived, or this account no longer exists. Reload the page.";
  // 0 = no reply. The add may have worked, so don't claim that it didn't.
  if (status === 0) return "The server didn't answer. Reload the page to check whether they were added.";
  return "Nobody was added. Please try again.";
}

// members: [{ id, name, email }]. projects: [{ id, title, people: [{ userId, projectRole }] }].
// onAdded(projectId, userId, projectRole) puts the new row in the page's list.
export default function AddToProject({ members, projects, onAdded }) {
  const router = useRouter();
  const [projectId, setProjectId] = useState(null);
  const [userId, setUserId] = useState("");
  const [projectRole, setProjectRole] = useState("member");
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState("");
  // { error: boolean, text, link? } shown under the button.
  const [result, setResult] = useState(null);
  // A ref, not state: it changes at once, so a double click can't send twice.
  const sendingRef = useRef(false);
  const memberRef = useRef(null);
  useOnLeave(() => { setResult(null); setFieldError(""); });

  // Nothing chosen yet, or the chosen project was archived since: use the first one.
  const project = projects.find((p) => p.id === projectId) ?? projects[0];
  if (!project) return null; // The "Project leads" section already says there are none.

  // Only people who aren't on the project yet can be picked. The server still
  // answers 409 if someone added them in the meantime.
  const onProject = new Set(project.people.map((p) => p.userId));
  const choices = members.filter((m) => !onProject.has(m.id));
  // A picked person who is already on the newly chosen project counts as no pick.
  const picked = choices.find((m) => String(m.id) === userId) ?? null;

  function pickProject(event) {
    setProjectId(Number(event.target.value));
    setResult(null);
    setFieldError("");
  }

  async function submit(event) {
    event.preventDefault();
    if (sendingRef.current) return;
    if (!picked) {
      setFieldError("Choose the person to add.");
      memberRef.current?.focus();
      return;
    }
    sendingRef.current = true;
    setSaving(true);
    setFieldError("");
    setResult(null);
    const target = project; // The project could change while we wait; keep this one.
    const person = picked;

    const added = await sendJson(`/api/projects/${target.id}/members`, "POST", { userId: person.id });
    if (added.status === 409) {
      // Another officer added them, or this page is out of date: fetch the
      // current list from the server so the dropdown and table catch up.
      router.refresh();
      finish({ error: true, text: `${person.name} is already on ${target.title}.` });
      return;
    }
    if (added.status !== 201 || !added.data?.member) {
      finish({ error: true, text: addProblem(added.status) });
      return;
    }
    onAdded(target.id, person.id, "member");

    if (projectRole === "lead") {
      const led = await sendJson(`/api/projects/${target.id}/members/${person.id}`, "PATCH", { projectRole: "lead" });
      if (led.status !== 200 || led.data?.member?.projectRole !== "lead") {
        finish({
          error: true,
          text: `${person.name} was added to ${target.title} as a member, but couldn't be made a lead. Change their role under Project leads below.`,
        });
        return;
      }
      onAdded(target.id, person.id, "lead");
    }

    setUserId("");
    finish({
      error: false,
      text: `Added ${person.name} to ${target.title} as ${projectRole === "lead" ? "a lead" : "a member"}.`,
      link: { href: `/officer/tasks?project=${target.id}`, text: "Assign them a task" },
    });
  }

  function finish(next) {
    sendingRef.current = false;
    setSaving(false);
    setResult(next);
  }

  return (
    <section aria-labelledby="add-to-project-heading" className="mt-16 border-t border-line pt-10">
      <h2 id="add-to-project-heading" className="text-xl font-semibold tracking-tight">Add someone to a project</h2>
      <p className="mt-2 max-w-prose text-sm text-muted">
        People on a project can be given its tasks. A lead can also edit the project. They need an account on the website first.
      </p>
      {/* POST: a submit before the JavaScript loads must not put the choices in the URL. */}
      <form method="post" noValidate onSubmit={submit} className="mt-6 grid max-w-3xl gap-6 sm:grid-cols-3">
        <FormField as="select" label="Project" name="projectId" value={project.id} onChange={pickProject} disabled={saving}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </FormField>
        <FormField
          as="select" label="Person" name="userId" required ref={memberRef}
          value={picked ? String(picked.id) : ""}
          onChange={(event) => { setUserId(event.target.value); setFieldError(""); setResult(null); }}
          disabled={saving}
          error={fieldError}
          hint={choices.length ? undefined : "Everyone with an account is already on this project."}
        >
          <option value="">Choose a person</option>
          {/* The email tells apart two people with the same name. */}
          {choices.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.email})</option>)}
        </FormField>
        <FormField
          as="select" label="Project role" name="projectRole"
          value={projectRole} onChange={(event) => setProjectRole(event.target.value)} disabled={saving}
        >
          {Object.entries(PROJECT_ROLES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </FormField>
        <div className="sm:col-span-3">
          {/* aria-disabled, not disabled: a disabled button would lose keyboard focus. */}
          <Button type="submit" aria-disabled={saving || undefined}>{saving ? "Adding…" : "Add to project"}</Button>
          {/* Both regions are always on the page, because screen readers only
              announce changes inside a live region that already existed.
              role="alert" reads a problem out at once; role="status" waits politely. */}
          <p role="alert" className="mt-3 text-sm text-danger">{result?.error ? result.text : null}</p>
          <p role="status" className="text-sm text-success">
            {result && !result.error && (
              <>
                {result.text}{" "}
                <Link href={result.link.href} className="text-accent underline underline-offset-2">{result.link.text}</Link>
              </>
            )}
          </p>
        </div>
      </form>
    </section>
  );
}
