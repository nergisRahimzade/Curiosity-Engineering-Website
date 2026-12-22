// W4D3-FE: Meeting notes on /officer/meetings/[id]: add, edit and delete them
// through the W4D2-BE notes API. Only project meetings take notes, so the page
// shows this only for those. Newest note first, like the API.
"use client";

import { useRef, useState } from "react";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { noteSchema } from "@/lib/meeting-validation";

// Sends JSON and returns { status, data }. status 0 = the server couldn't be reached.
async function send(url, method, body) {
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { status: res.status, data };
  } catch {
    return { status: 0, data: null };
  }
}

// What went wrong, in words, for a failed save. `what` is "saved" or "deleted".
function problemText({ status, data }, what) {
  if (status === 400) return data?.errors?.[0]?.message ?? `The note wasn't ${what}. Check it and try again.`;
  if (status === 401) return `Your login has expired, so the note wasn't ${what}. Log in again in another tab, then try again.`;
  if (status === 403) return `You no longer have officer access, so the note wasn't ${what}.`;
  if (status === 404) return "This note or meeting no longer exists. Reload the page to see the latest notes.";
  if (status === 0) return `We couldn't reach the server, so the note wasn't ${what}. Check your connection and try again.`;
  return `Something went wrong on our side, so the note wasn't ${what}. Please try again.`;
}

const when = (moment) => `${formatEventDate(moment)}, ${formatEventTime(moment)}`;

// The same rule as the API, checked first so an empty note never leaves the browser.
const checkNote = (content) => noteSchema.safeParse({ content }).error?.issues?.[0]?.message ?? "";

export default function MeetingNotes({ eventId, initialNotes }) {
  const [notes, setNotes] = useState(initialNotes);
  const [notice, setNotice] = useState("");
  const headingRef = useRef(null);
  const base = `/api/events/${eventId}/notes`;

  return (
    <section aria-labelledby="notes-heading" className="mt-12 border-t border-line pt-10">
      <h2 id="notes-heading" ref={headingRef} tabIndex={-1} className="text-xl font-semibold tracking-tight">Meeting notes</h2>
      <p className="mt-2 text-sm text-muted">Only officers can see these notes.</p>
      {/* Announces "Note added." and the like without moving focus. */}
      <p role="status" className="mt-2 text-sm font-medium text-success">{notice}</p>

      <AddNote
        url={base}
        onAdded={(note) => { setNotes((list) => [note, ...list]); setNotice("Note added."); }}
      />

      {notes.length === 0 ? (
        <p className="mt-8 text-muted">No notes yet. Add the first one above.</p>
      ) : (
        <ul className="mt-8 space-y-6">
          {notes.map((note) => (
            <li key={note.id}>
              <Note
                note={note}
                url={`${base}/${note.id}`}
                onSaved={(saved) => { setNotes((list) => list.map((n) => (n.id === saved.id ? saved : n))); setNotice("Note saved."); }}
                onDeleted={() => {
                  setNotes((list) => list.filter((n) => n.id !== note.id));
                  setNotice("Note deleted.");
                  // W5D5-FE: the note's own buttons are gone, so focus goes to the heading.
                  requestAnimationFrame(() => headingRef.current?.focus());
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AddNote({ url, onAdded }) {
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fieldRef = useRef(null);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const problem = checkNote(content);
    if (problem) { setError(problem); fieldRef.current?.focus(); return; }
    setSaving(true);
    setError("");
    const reply = await send(url, "POST", { content });
    setSaving(false);
    if (reply.status === 201 && reply.data?.note) {
      setContent("");
      onAdded(reply.data.note);
      return;
    }
    // Keep the typed text, and put focus back where the problem is.
    setError(problemText(reply, "saved"));
    fieldRef.current?.focus();
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="mt-6 space-y-4">
      <FormField
        as="textarea"
        rows={5}
        label="New note"
        hint="Decisions, action items and who will do them."
        name="content"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        error={error}
        readOnly={saving}
        ref={fieldRef}
      />
      <Button type="submit" aria-disabled={saving || undefined}>{saving ? "Adding…" : "Add note"}</Button>
    </form>
  );
}

function Note({ note, url, onSaved, onDeleted }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const fieldRef = useRef(null);
  const editButtonRef = useRef(null);
  const label = `note by ${note.author.name}, ${when(note.createdAt)}`;

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    const problem = checkNote(draft);
    if (problem) { setError(problem); fieldRef.current?.focus(); return; }
    setBusy(true);
    setError("");
    const reply = await send(url, "PATCH", { content: draft });
    setBusy(false);
    if (reply.status === 200 && reply.data?.note) {
      setEditing(false);
      onSaved(reply.data.note);
      // Back to the Edit button, so keyboard users don't lose their place.
      requestAnimationFrame(() => editButtonRef.current?.focus());
      return;
    }
    setError(problemText(reply, "saved"));
    fieldRef.current?.focus();
  }

  function cancelEdit() {
    setEditing(false);
    setDraft(note.content);
    setError("");
    // The Cancel button disappears, so go back to Edit (as after saving).
    requestAnimationFrame(() => editButtonRef.current?.focus());
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError("");
    const reply = await send(url, "DELETE");
    setBusy(false);
    if (reply.status === 204) { setConfirming(false); onDeleted(); return; }
    setError(problemText(reply, "deleted"));
  }

  return (
    <article aria-label={label} className="rounded-lg border border-line p-4">
      <p className="text-sm text-muted">
        {note.author.name} · <time dateTime={note.createdAt}>{when(note.createdAt)}</time>
      </p>
      {editing ? (
        <form method="post" noValidate onSubmit={save} className="mt-3 space-y-4">
          <FormField
            as="textarea"
            rows={5}
            label="Edit note"
            name="content"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            error={error}
            readOnly={busy}
            ref={fieldRef}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" size="sm" aria-disabled={busy || undefined}>{busy ? "Saving…" : "Save note"}</Button>
            <Button size="sm" variant="ghost" onClick={cancelEdit}>Cancel</Button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-2 whitespace-pre-line break-words">{note.content}</p>
          {error && !confirming && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              ref={editButtonRef}
              size="sm"
              variant="secondary"
              aria-label={`Edit ${label}`}
              onClick={() => { setEditing(true); setDraft(note.content); setError(""); requestAnimationFrame(() => fieldRef.current?.focus()); }}
            >
              Edit
            </Button>
            <Button size="sm" variant="ghost" aria-label={`Delete ${label}`} onClick={() => { setError(""); setConfirming(true); }}>
              Delete
            </Button>
          </div>
        </>
      )}
      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this note?"
        footer={<>
          <Button variant="ghost" onClick={() => setConfirming(false)} aria-disabled={busy || undefined}>Cancel</Button>
          <Button onClick={remove} aria-disabled={busy || undefined}>{busy ? "Deleting…" : "Delete note"}</Button>
        </>}
      >
        <p>The note by {note.author.name} will be removed for every officer. This can&apos;t be undone.</p>
        {confirming && error && <p role="alert" className="mt-3 text-danger">{error}</p>}
      </Modal>
    </article>
  );
}
