// W4D3-FE: The attendee list on /officer/meetings/[id]. Each person has a
// dropdown: Not marked / Present / Absent. A change saves at once through the
// W4D2-BE attendance API: PUT for Present or Absent, DELETE for Not marked.
"use client";

import { useState } from "react";
import Badge from "@/components/Badge";
import { rowSelectClass } from "@/components/FormField";
import Table from "@/components/Table";
import { ATTENDANCE_STATUS_LABELS, ATTENDANCE_STATUSES } from "@/lib/meeting-validation";

// What a refused save means for the officer.
function problemText(status) {
  if (status === 401) return "You're logged out. Log in again, then try again.";
  if (status === 403) return "You no longer have officer access, so this wasn't saved.";
  if (status === 404) return "This person or meeting no longer exists. Reload the page.";
  if (status === 0) return "We couldn't reach the server, so this wasn't saved.";
  return "This couldn't be saved. Please try again.";
}

export default function AttendanceList({ eventId, initialPeople, isProjectMeeting }) {
  const [people, setPeople] = useState(initialPeople);
  const present = people.filter((p) => p.status === "present").length;
  const absent = people.filter((p) => p.status === "absent").length;

  const setStatus = (id, status) => setPeople((list) => list.map((p) => (p.id === id ? { ...p, status } : p)));

  return (
    <section aria-labelledby="attendance-heading" className="mt-12 border-t border-line pt-10">
      <h2 id="attendance-heading" className="text-xl font-semibold tracking-tight">Attendance</h2>
      <p className="mt-2 text-sm text-muted">
        Mark who came. Each change saves straight away.
        {isProjectMeeting ? " People on the project are listed first." : ""}
      </p>
      {/* The count is announced politely when it changes. */}
      <p aria-live="polite" className="mt-3 font-medium">
        {present} present · {absent} absent · {people.length - present - absent} not marked
      </p>
      <Table
        caption="Attendee list"
        hideCaption
        id="attendee-list"
        className="mt-6"
        rows={people}
        rowHeader="name"
        empty="There are no club accounts yet."
        columns={[
          {
            key: "name", header: "Name",
            render: (row) => (
              <span className="flex flex-wrap items-center gap-2">
                <span className="break-words">{row.name}</span>
                {isProjectMeeting && row.onProject && <Badge tone="accent">On project</Badge>}
              </span>
            ),
          },
          {
            key: "status", header: "Attendance",
            render: (row) => <AttendanceSelect eventId={eventId} person={row} onSaved={setStatus} />,
          },
        ]}
      />
    </section>
  );
}

function AttendanceSelect({ eventId, person, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const messageId = `attendance-${person.id}-message`;

  async function change(event) {
    if (saving) return; // one save at a time
    const next = event.target.value; // "" = Not marked
    setSaving(true);
    setMessage(null);
    let status = 0;
    try {
      const res = await fetch(`/api/events/${eventId}/attendance/${person.id}`, {
        method: next ? "PUT" : "DELETE",
        cache: "no-store",
        headers: next ? { "Content-Type": "application/json" } : undefined,
        body: next ? JSON.stringify({ status: next }) : undefined,
      });
      status = res.status;
    } catch {
      // No network: status stays 0.
    }
    setSaving(false);
    // Removing a mark that's already gone (404 on DELETE) still ends "not marked".
    if (status === 200 || status === 204 || (!next && status === 404)) {
      onSaved(person.id, next || null);
      setMessage({ error: false, text: "Saved." });
    } else {
      // The dropdown stays on the saved value, because its value comes from the list.
      setMessage({ error: true, text: problemText(status) });
    }
  }

  return (
    <div className="sm:min-w-40">
      <select
        aria-label={`Attendance for ${person.name}`}
        aria-describedby={message ? messageId : undefined}
        value={person.status ?? ""}
        onChange={change}
        // Not disabled: that would drop keyboard focus in the middle of the list.
        aria-disabled={saving || undefined}
        className={rowSelectClass}
      >
        <option value="">Not marked</option>
        {ATTENDANCE_STATUSES.map((value) => <option key={value} value={value}>{ATTENDANCE_STATUS_LABELS[value]}</option>)}
      </select>
      <p id={messageId} role="status" className={`mt-1 text-xs ${message?.error ? "text-danger" : "text-success"}`}>
        {saving ? "Saving…" : message?.text}
      </p>
    </div>
  );
}
