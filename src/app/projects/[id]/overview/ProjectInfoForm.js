"use client";

// W3D2-FE: The "Public information" form on /projects/[id]/overview.
// Saves through PATCH /api/projects/[id] (W3D1-BE), which allows officers and
// this project's lead. The browser check reuses the API's own Zod schemas
// from src/lib/project-api.js, so both sides apply the same rules.
//
// Not here on purpose: the photo (uploads are W3D3) and publishing/archiving
// (the API rejects isPublic and archived until the club decides who may
// change them; see the W3D1-BE handoff).

import FormField from "@/components/FormField";
import { FormProblem, SaveBar, issuesToFieldErrors, useSaveForm } from "@/components/projects/SaveForm";
import { projectDatesSchema, updateProjectSchema } from "@/lib/project-api";

const FIELDS = ["title", "summary", "status", "startDate", "endDate"];
const LABELS = {
  title: "Title",
  summary: "Summary",
  status: "Status",
  startDate: "Start date",
  endDate: "End date",
};
const DATE_FIELDS = ["startDate", "endDate"];

// The API sends dates as "2026-03-01T00:00:00.000Z"; date inputs want "2026-03-01".
function dateValue(value) {
  return typeof value === "string" ? value.slice(0, 10) : "";
}

// Only the changed fields. An empty date box means "no date" (null).
function toBody(values, changed) {
  const body = {};
  for (const field of changed) {
    body[field] = DATE_FIELDS.includes(field) ? values[field] || null : values[field];
  }
  return body;
}

function check(values, body, fieldRefs) {
  // A half-typed date ("03/__/2026") reads as "" in browsers, which would
  // quietly clear the saved date. badInput tells the two apart.
  const errors = {};
  for (const field of DATE_FIELDS) {
    if (fieldRefs[field]?.validity?.badInput) {
      errors[field] = `Finish typing ${LABELS[field].toLowerCase()}, or clear it.`;
    }
  }

  const fieldCheck = updateProjectSchema.safeParse(body);
  if (!fieldCheck.success) {
    Object.assign(errors, { ...issuesToFieldErrors(fieldCheck.error.issues, LABELS), ...errors });
  }

  // The API compares the dates after merging with the saved ones; so do we.
  const dateCheck = projectDatesSchema.safeParse({
    startDate: values.startDate || null,
    endDate: values.endDate || null,
  });
  if (!dateCheck.success) {
    Object.assign(errors, { ...issuesToFieldErrors(dateCheck.error.issues, LABELS), ...errors });
  }
  return errors;
}

// A 200 reply is { project } with every public field.
function readSaved(data) {
  const p = data?.project;
  if (!p || typeof p.title !== "string") return null;
  return {
    title: p.title,
    summary: p.summary ?? "",
    status: p.status ?? "",
    startDate: dateValue(p.startDate),
    endDate: dateValue(p.endDate),
  };
}

export default function ProjectInfoForm({ project }) {
  const form = useSaveForm({
    fields: FIELDS,
    labels: LABELS,
    initial: {
      title: project.title,
      summary: project.summary,
      status: project.status,
      startDate: project.startDate ?? "",
      endDate: project.endDate ?? "",
    },
    url: `/api/projects/${project.id}`,
    toBody,
    check,
    readSaved,
    savedText: "Public information saved.",
  });
  const { values, errors, saving } = form;

  // readOnly, not disabled, while saving: disabling drops keyboard focus.
  const field = (name) => ({
    name,
    ref: form.fieldRef(name),
    value: values[name],
    onChange: form.update,
    error: errors[name],
    readOnly: saving,
  });

  return (
    // noValidate: our own messages replace the browser's pop-up bubbles.
    <form onSubmit={form.handleSubmit} noValidate className="mt-6 space-y-6">
      <FormProblem problem={form.problem} problemRef={form.problemRef} />

      {/* No maxLength: it silently cuts pasted text. The 200-character limit
          is checked on Save instead, with a message. */}
      <FormField label="Title" required {...field("title")} />
      <FormField
        as="textarea"
        label="Summary"
        required
        rows={5}
        hint="Shown on the public project page once the project is published."
        {...field("summary")}
      />
      <FormField
        label="Status"
        required
        hint="For example: Planning, Active or Completed."
        {...field("status")}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Start date" type="date" hint="Optional." {...field("startDate")} />
        <FormField label="End date" type="date" hint="Optional." {...field("endDate")} />
      </div>

      <SaveBar label="Save public information" saving={saving} notice={form.notice} />
    </form>
  );
}
