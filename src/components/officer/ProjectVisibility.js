// Frontend 6: Publish, Unpublish, Archive and Bring back, on /officer/projects.
//
// Everything goes through PATCH /api/projects/[id] (Backend 5), which checks
// again on the server that the person asking is an officer:
//   { isPublic: true | false }   publish / unpublish
//   { archived: true | false }   archive / bring back
// Each one changes what other people can see, so a dialog asks first.
"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import { focusFormAfterChange } from "@/components/JumpLink";
import Modal from "@/components/Modal";
import useOnLeave from "@/components/officer/useOnLeave";
import { sendJson } from "@/lib/send-json";

// What each button sends, and the words in its dialog. `is(project)` checks the
// server's reply, so the page never says "published" without proof.
const ACTIONS = {
  publish: {
    button: "Publish", busy: "Publishing…", title: "Publish this project?",
    body: { isPublic: true }, is: (project) => project.isPublic === true,
    text: () => "Anyone can see it on the public projects page, even without an account. They see the version you last saved.",
  },
  unpublish: {
    button: "Unpublish", busy: "Unpublishing…", title: "Unpublish this project?",
    body: { isPublic: false }, is: (project) => project.isPublic === false,
    text: () => "It disappears from the public projects page. Its members and the officers can still see it, and you can publish it again.",
  },
  archive: {
    button: "Archive", busy: "Archiving…", title: "Archive this project?",
    body: { archived: true }, is: (project) => project.archived === true,
    text: () => "It disappears for everyone, including its members and their task lists. Nothing is deleted, and an officer can bring it back. Save any changes in the form first, because archiving closes it.",
  },
  restore: {
    button: "Bring back", busy: "Bringing back…", title: "Bring this project back?",
    body: { archived: false }, is: (project) => project.archived === false,
    // Archiving doesn't unpublish (Backend 5), so say what the public will see.
    text: (project) => project.isPublic
      ? "It was published before it was archived, so the public can see it again right away."
      : "Its members and the officers can see it again. It stays private until you publish it.",
  },
};

function problemText(status) {
  if (status === 401) return "You're logged out, so nothing changed. Log in again, then try again.";
  if (status === 403) return "You no longer have officer access, so nothing changed.";
  if (status === 404) return "This project was archived or no longer exists. Reload the page.";
  // 0 = no reply. It may have worked, so don't claim that it didn't.
  if (status === 0) return "The server didn't answer. Reload the page to check whether it changed.";
  return "Nothing changed. Please try again.";
}

// The dialog's state, shared by both components below.
// onDone(name, project) runs once the server has confirmed the change.
function useVisibilityAction(onDone) {
  const [pending, setPending] = useState(null); // { name, project }
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  // A ref, not state: it changes at once, so a double click can't send twice.
  const sendingRef = useRef(false);
  // False once the officer leaves: a late reply must not move them back here.
  const leftRef = useRef(false);
  useOnLeave(() => { leftRef.current = true; setPending(null); setProblem(""); });

  function ask(name, project) {
    if (sendingRef.current) return; // one change at a time
    leftRef.current = false;
    setProblem("");
    setPending({ name, project });
  }

  async function confirm() {
    if (sendingRef.current || !pending) return;
    const { name, project } = pending;
    sendingRef.current = true;
    setSaving(true);
    setProblem("");
    const { status, data } = await sendJson(`/api/projects/${project.id}`, "PATCH", ACTIONS[name].body);
    sendingRef.current = false;
    setSaving(false);
    if (leftRef.current) return;
    if (status !== 200 || !data?.project || !ACTIONS[name].is(data.project)) {
      setProblem(problemText(status));
      return;
    }
    setPending(null);
    onDone(name, data.project);
  }

  // Esc or × close the dialog even while saving. The save still finishes, and
  // <ClosedProblem> shows on the page if it failed.
  const close = () => setPending(null);
  return { pending, saving, problem, ask, confirm, close };
}

function ConfirmDialog({ action }) {
  const { pending, saving, problem, confirm, close } = action;
  const words = pending && ACTIONS[pending.name];
  return (
    <Modal
      open={pending !== null}
      onClose={close}
      title={words?.title ?? ""}
      footer={
        <>
          {/* aria-disabled, not disabled: that would drop keyboard focus out of the dialog. */}
          <Button variant="ghost" onClick={close} aria-disabled={saving || undefined}>Cancel</Button>
          <Button onClick={confirm} aria-disabled={saving || undefined}>{saving ? words?.busy : words?.button}</Button>
        </>
      }
    >
      {pending && <>
        <p className="font-semibold break-words">{pending.project.title}</p>
        <p className="mt-2">{words.text(pending.project)}</p>
      </>}
      {/* Always here, because screen readers only announce changes inside a
          live region that already existed. */}
      <p role="alert" className="text-danger not-empty:mt-4">{problem}</p>
    </Modal>
  );
}

// A failure that arrived after the dialog was closed.
function ClosedProblem({ action }) {
  return <p role="alert" className="text-sm text-danger not-empty:mt-3">{action.pending ? "" : action.problem}</p>;
}

// Above the edit form: is this project published, and the buttons to change it.
// project: { id, title, isPublic }
export default function ProjectVisibility({ project }) {
  const router = useRouter();
  const [isPublic, setIsPublic] = useState(project.isPublic);
  const [message, setMessage] = useState("");
  // When fresh server data arrives (router.refresh, or another officer's
  // change), it wins over what this page remembered.
  const [seen, setSeen] = useState(project.isPublic);
  if (seen !== project.isPublic) {
    setSeen(project.isPublic);
    setIsPublic(project.isPublic);
  }
  useOnLeave(() => setMessage(""));

  const action = useVisibilityAction((name, saved) => {
    if (name === "archive") {
      // The editor can't open an archived project, so go to where it is now.
      const next = `/officer/projects?archived=${project.id}#archived`;
      focusFormAfterChange(next);
      router.replace(next);
      return;
    }
    setIsPublic(saved.isPublic);
    setMessage(saved.isPublic ? "Published." : "Unpublished. The public can't see it anymore.");
    router.refresh(); // updates "Published" / "Private" in the list
  });

  function ask(name) {
    setMessage("");
    action.ask(name, { ...project, isPublic });
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        {/* Same words as PublishedBadge in ProjectGrid.js. That file also loads
            the database, so it can't be used in a browser component. */}
        {isPublic ? <Badge tone="success">Published</Badge> : <Badge>Not published</Badge>}
        {/* Secondary: "Save changes" stays the one main button on the page. */}
        <Button variant="secondary" size="sm" aria-disabled={action.saving || undefined} onClick={() => ask(isPublic ? "unpublish" : "publish")}>
          {isPublic ? "Unpublish" : "Publish"}
        </Button>
        <Button variant="secondary" size="sm" aria-disabled={action.saving || undefined} onClick={() => ask("archive")}>Archive</Button>
      </div>
      <p role="status" className="text-sm text-success not-empty:mt-3">
        {message}
        {message && isPublic && <>{" "}<Link href={`/projects/${project.id}`} className="text-accent underline underline-offset-2">See the public page</Link></>}
      </p>
      <ClosedProblem action={action} />
      <ConfirmDialog action={action} />
    </div>
  );
}

// The rows under "Archived projects", each with a "Bring back" button.
// projects: [{ id, title, statusLabel, isPublic }]
export function ArchivedProjects({ projects }) {
  const router = useRouter();
  const action = useVisibilityAction((name, saved) => {
    // Open it in the editor, which shows whether it's published.
    const next = `/officer/projects?edit=${saved.id}#editor`;
    focusFormAfterChange(next);
    router.replace(next);
  });

  return (
    <>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {projects.map((project) => (
          <li key={project.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <span className="min-w-0 break-words">
              <span className="block font-medium">{project.title}</span>
              {project.statusLabel && <span className="mt-1 block text-sm text-muted">{project.statusLabel}</span>}
            </span>
            {/* The title is in the name, so screen readers can tell the buttons apart. */}
            <Button variant="secondary" size="sm" aria-disabled={action.saving || undefined} onClick={() => action.ask("restore", project)}>
              Bring back<span className="sr-only"> {project.title}</span>
            </Button>
          </li>
        ))}
      </ul>
      <ClosedProblem action={action} />
      <ConfirmDialog action={action} />
    </>
  );
}
