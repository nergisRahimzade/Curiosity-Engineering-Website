"use client";
// W4D2-FE: The status dropdown for a task assigned to me. Picking a status saves
// it at once (PATCH /api/tasks/[id] with { status }); there's no Save button.
//
// The API decides who may change a status (the assignee or an officer), so this
// only shows the dropdown where it's likely to work. If the save is refused, the
// dropdown goes back to the saved status and says why.
import { useState } from "react";
import { rowSelectClass } from "@/components/FormField";
import { TASK_STATUS_LABELS, TASK_STATUSES } from "@/lib/task-validation";

// What each refusal means for the person using the dropdown.
function failureText(status) {
  if (status === 401) return "You're logged out. Log in again to change the status.";
  if (status === 403 || status === 404) return "You can't change this task any more. It may have been reassigned or deleted.";
  return "The status couldn't be saved. Please try again.";
}

export default function TaskStatusSelect({ taskId, taskTitle, status }) {
  const [saved, setSaved] = useState(status);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  async function change(event) {
    if (saving) return; // one save at a time
    const next = event.target.value;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        setMessage({ error: true, text: failureText(res.status) });
        return;
      }
      const body = await res.json();
      setSaved(body.task.status);
      setMessage({ error: false, text: "Saved." });
    } catch {
      setMessage({ error: true, text: failureText(0) });
    } finally {
      setSaving(false);
    }
  }

  const messageId = `task-${taskId}-status-message`;
  return (
    <div className="sm:min-w-36">
      {/* The label names the task, so a screen reader says which task's status this is. */}
      <select
        aria-label={`Status of ${taskTitle}`}
        aria-describedby={message ? messageId : undefined}
        value={saved}
        onChange={change}
        // Not disabled: that would drop keyboard focus.
        aria-disabled={saving || undefined}
        className={rowSelectClass}
      >
        {TASK_STATUSES.map((value) => (
          <option key={value} value={value}>{TASK_STATUS_LABELS[value]}</option>
        ))}
        {/* An old row with an unknown status still shows its real value. */}
        {!TASK_STATUSES.includes(saved) && <option value={saved}>{saved}</option>}
      </select>
      {/* role="status" announces "Saved." or the error without moving focus. */}
      <p id={messageId} role="status" className={`mt-1 text-xs ${message?.error ? "text-danger" : "text-success"}`}>
        {saving ? "Saving…" : message?.text}
      </p>
    </div>
  );
}
