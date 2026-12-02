"use client";

// W3D2-FE: The "Private overview" form on /projects/[id]/overview: goals,
// plan, budget notes and risks. Saves through PATCH
// /api/projects/[id]/overview (W3D2-BE), for officers and this project's lead.
//
// The API's overviewSchema lives in src/lib/project-management.js, which
// loads Prisma, so a browser file can't import it. The browser repeats its
// one rule instead (at most 10,000 characters after trimming spaces), and
// the API's 400 reply is shown on the right field if the two ever differ.
// If the API's limit changes, change OVERVIEW_MAX_LENGTH too.
//
// No maxLength attribute on purpose: it silently cuts pasted text, so a long
// paste would lose its end without any warning.

import FormField from "@/components/FormField";
import { FormProblem, SaveBar, useSaveForm } from "@/components/projects/SaveForm";

const OVERVIEW_MAX_LENGTH = 10000;
const FIELDS = ["goals", "plan", "budgetNotes", "risks"];
const LABELS = {
  goals: "Goals",
  plan: "Plan",
  budgetNotes: "Budget notes",
  risks: "Risks",
};
const HINTS = {
  goals: "What the project should achieve.",
  plan: "Milestones, timeline and who does what.",
  budgetNotes: "What you expect to spend. Officers log real expenses separately.",
  risks: "What could go wrong, and what you'll do about it.",
};
// Show a running count only near the limit, to keep the hint short.
const COUNT_FROM = 9000;

// Only the changed fields. Empty (or only spaces) clears the field: the API
// takes null as "clear".
function toBody(values, changed) {
  const body = {};
  for (const field of changed) {
    body[field] = values[field].trim() === "" ? null : values[field];
  }
  return body;
}

// Same rule as the API: trim, then at most 10,000 characters. String length
// counts the same way in both places (JavaScript string length).
function check(values, body) {
  const errors = {};
  for (const field of Object.keys(body)) {
    const length = (body[field] ?? "").trim().length;
    if (length > OVERVIEW_MAX_LENGTH) {
      errors[field] =
        `${LABELS[field]} can be at most ${OVERVIEW_MAX_LENGTH.toLocaleString("en-US")} characters. ` +
        `It has ${length.toLocaleString("en-US")}.`;
    }
  }
  return errors;
}

// A 200 reply is { overview } with all four fields (null when empty).
function readSaved(data) {
  const o = data?.overview;
  if (!o || typeof o !== "object") return null;
  return Object.fromEntries(FIELDS.map((field) => [field, o[field] ?? ""]));
}

function hintFor(field, value) {
  const length = value.trim().length;
  if (length < COUNT_FROM) return `Optional. ${HINTS[field]}`;
  return `${HINTS[field]} ${length.toLocaleString("en-US")} of ${OVERVIEW_MAX_LENGTH.toLocaleString("en-US")} characters.`;
}

export default function OverviewForm({ projectId, overview }) {
  const form = useSaveForm({
    fields: FIELDS,
    labels: LABELS,
    initial: overview,
    url: `/api/projects/${projectId}/overview`,
    toBody,
    check,
    readSaved,
    savedText: "Private overview saved.",
  });
  const { values, errors, saving } = form;

  return (
    // method="post": if Save is pressed before the page's JavaScript has
    // loaded, the browser submits the form itself. The default (GET) would put
    // every field in the URL, and so in browser history and server logs.
    // A POST keeps the text in the request body. Once the JavaScript runs,
    // handleSubmit stops that and sends the PATCH instead.
    <form method="post" onSubmit={form.handleSubmit} noValidate className="mt-6 space-y-6">
      <FormProblem problem={form.problem} problemRef={form.problemRef} />

      {FIELDS.map((name) => (
        <FormField
          key={name}
          as="textarea"
          rows={5}
          label={LABELS[name]}
          name={name}
          ref={form.fieldRef(name)}
          value={values[name]}
          onChange={form.update}
          hint={hintFor(name, values[name])}
          error={errors[name]}
          readOnly={saving}
        />
      ))}

      <SaveBar label="Save private overview" saving={saving} notice={form.notice} />
    </form>
  );
}
