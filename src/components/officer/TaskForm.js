// W4D1-FE: The officer's add/edit task form on /officer/tasks. Saves through the
// W4D1-BE tasks API: POST /api/tasks for a new task, PATCH /api/tasks/[id] for an
// existing one (only the changed fields), DELETE /api/tasks/[id] to remove it.
//
// It uses the shared useSaveForm hook (W3D2-FE), so it keeps typed text after a
// failure, moves focus to the problem and blocks double submits like every other
// form. The browser check uses the API's own Zod schemas (task-validation.js);
// the API checks everything again, including that the assignee is on the project.
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { focusFormAfterChange } from "@/components/JumpLink";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import { FormProblem, SaveBar, useSaveForm } from "@/components/projects/SaveForm";
import { issuesToFieldErrors } from "@/lib/form-errors";
import { TASK_STATUS_LABELS, createTaskSchema, updateTaskSchema } from "@/lib/task-validation";

// Field names in page order, so focus goes to the first wrong one.
const FIELDS = ["title", "description", "assigneeId", "status", "dueDate"];
const LABELS = {
  title: "Title",
  description: "Description",
  assigneeId: "Assigned to",
  status: "Status",
  dueDate: "Due date",
};

// A task from the server → the strings the form fields hold.
function formValues(task) {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    assigneeId: task?.assignee ? String(task.assignee.id) : "",
    status: task?.status ?? "todo",
    dueDate: task?.dueDate ?? "",
  };
}

// The form's strings → the JSON the API expects, for the changed fields only.
// Empty boxes mean "none": no assignee, no due date (null).
function toBody(values, changed) {
  const body = {};
  for (const field of changed) {
    if (field === "assigneeId") body.assigneeId = values.assigneeId === "" ? null : Number(values.assigneeId);
    else if (field === "dueDate") body.dueDate = values.dueDate || null;
    else body[field] = values[field];
  }
  return body;
}

export default function TaskForm({ projectId, task, members }) {
  const router = useRouter();
  const isNew = !task;
  const baseUrl = `/officer/tasks?project=${projectId}`;

  const form = useSaveForm({
    fields: FIELDS,
    labels: LABELS,
    initial: formValues(task),
    url: isNew ? "/api/tasks" : `/api/tasks/${task.id}`,
    method: isNew ? "POST" : "PATCH",
    isNew,
    noun: "task",
    toBody: (values, changed) => (isNew ? { projectId, ...toBody(values, changed) } : toBody(values, changed)),
    check: (_values, body, fieldRefs) => {
      const errors = issuesToFieldErrors(
        (isNew ? createTaskSchema : updateTaskSchema).safeParse(body).error?.issues ?? [],
        LABELS,
      );
      // A half-typed date reads as "" and would quietly clear the due date.
      if (fieldRefs.dueDate?.validity?.badInput) errors.dueDate = "Finish typing the due date, or clear it.";
      return errors;
    },
    // A 200/201 reply is { task } (toTask in src/lib/tasks.js).
    readSaved: (data) => (data?.task?.id && typeof data.task.title === "string" ? formValues(data.task) : null),
    savedText: "Task saved.",
    // After creating, open the new task's editor, like the other officer forms.
    afterSave: (data) => {
      if (!isNew) return false;
      const editor = `${baseUrl}&edit=${data.task.id}#editor`;
      focusFormAfterChange(editor);
      router.replace(editor);
      return true;
    },
  });
  const { values, errors, saving } = form;

  // readOnly, not disabled, while saving: disabling drops keyboard focus.
  const field = (name) => ({
    name, value: values[name], onChange: form.update, error: errors[name],
    ref: form.fieldRef(name), readOnly: saving,
  });

  // The saved assignee may have left the project since. Keep them in the list
  // (marked) so opening the form doesn't silently change who the task is for.
  const assigneeGone = task?.assignee && !members.some((member) => member.id === task.assignee.id);

  return (
    <section aria-labelledby="task-editor-heading" className="min-w-0">
      <h2 id="task-editor-heading" className="text-xl font-semibold tracking-tight">
        {isNew ? "Add task" : "Edit task"}
      </h2>
      <p className="mt-3 text-sm text-muted">
        The person assigned can see this project&apos;s tasks and change the status of their own.
      </p>

      {/* POST: a submit before the JavaScript loads must not put field text in the URL. */}
      <form method="post" noValidate onSubmit={form.handleSubmit} className="mt-6 space-y-6">
        <FormProblem problem={form.problem} problemRef={form.problemRef} />
        <FormField label="Title" required {...field("title")} />
        <FormField as="textarea" rows={4} label="Description" hint="Optional. What needs doing, and how to know it's done." {...field("description")} />
        <FormField
          as="select"
          label="Assigned to"
          hint={members.length ? "Only people on this project can be assigned." : "Nobody is on this project yet, so the task stays unassigned for now."}
          {...field("assigneeId")}
          disabled={saving}
        >
          <option value="">Not assigned yet</option>
          {assigneeGone && <option value={task.assignee.id}>{task.assignee.name} (no longer on this project)</option>}
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}{member.projectRole === "lead" ? " (lead)" : ""}
            </option>
          ))}
        </FormField>
        <div className="grid gap-6 sm:grid-cols-2">
          <FormField as="select" label="Status" required {...field("status")} disabled={saving}>
            {Object.entries(TASK_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </FormField>
          <FormField label="Due date" type="date" hint="Optional." {...field("dueDate")} />
        </div>
        <SaveBar label={isNew ? "Create task" : "Save changes"} saving={saving} notice={form.notice} />
      </form>

      {!isNew && <DeleteTask taskId={task.id} title={task.title} afterDelete={`${baseUrl}&deleted=1`} />}
    </section>
  );
}

const DELETE_PROBLEMS = {
  401: "Your login has expired, so the task wasn't deleted. Log in again in another tab, then try again.",
  403: "You no longer have officer access, so the task wasn't deleted.",
  404: "This task was already deleted, or its project was archived.",
};

// "Delete task" asks first in a Modal: deleting can't be undone.
function DeleteTask({ taskId, title, afterDelete }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState("");
  // A ref, not state: it changes at once, so a double click can't send twice.
  const sendingRef = useRef(false);

  async function remove() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setDeleting(true);
    setProblem("");
    let status = 0;
    try {
      status = (await fetch(`/api/tasks/${taskId}`, { method: "DELETE", cache: "no-store" })).status;
    } catch {
      // No network: status stays 0.
    }
    if (status === 204) {
      // Stay locked while the page changes, so Enter can't send a second delete.
      // replace() alone reads the list again (the page is dynamic). An extra
      // refresh() here raced the navigation and dropped the "Task deleted." notice.
      // W5D5-FE: this form and its focused button are about to disappear.
      focusFormAfterChange(`${afterDelete}#editor`);
      router.replace(afterDelete);
      return;
    }
    sendingRef.current = false;
    setDeleting(false);
    setProblem(DELETE_PROBLEMS[status] ?? (status
      ? "Something went wrong on our side, so the task wasn't deleted. Please try again."
      : "We couldn't reach the server, so the task wasn't deleted. Check your connection and try again."));
  }

  return (
    <div className="mt-10 border-t border-line pt-8">
      <h3 className="text-lg font-semibold tracking-tight">Delete task</h3>
      <p className="mt-2 text-sm text-muted">Removes the task for everyone. This can&apos;t be undone.</p>
      <Button variant="secondary" className="mt-4" onClick={() => { setProblem(""); setOpen(true); }}>
        Delete task
      </Button>
      <Modal
        open={open}
        // Esc or × close it. A delete already sent still finishes and leaves the page.
        onClose={() => setOpen(false)}
        title="Delete this task?"
        footer={<>
          <Button variant="ghost" onClick={() => setOpen(false)} aria-disabled={deleting || undefined}>Cancel</Button>
          <Button onClick={remove} aria-disabled={deleting || undefined}>{deleting ? "Deleting…" : "Delete task"}</Button>
        </>}
      >
        <p>&ldquo;<span className="break-words">{title}</span>&rdquo; will be removed for everyone on the project.</p>
        {problem && <p role="alert" className="mt-3 text-danger">{problem}</p>}
      </Modal>
    </div>
  );
}
