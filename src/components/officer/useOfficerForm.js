// W3D5-FE: The officer add/edit forms' save logic. It is the shared
// useSaveForm hook (W3D2-FE, projects/SaveForm.js) with the officer settings:
// POST for a new record, PATCH for an existing one, and the event time rules
// from officer-forms.js. One save lifecycle means every form on the site keeps
// typed text, moves focus and blocks double submits the same way.
"use client";

import { useRouter } from "next/navigation";
import { focusFormAfterChange } from "@/components/JumpLink";
import { useSaveForm } from "@/components/projects/SaveForm";
import {
  CONTENT_LABELS, FIELD_LABELS, formValues, changedPayload, validateForm,
} from "@/lib/officer-forms";

// Field names in page order, so focus goes to the first wrong one.
const FIELDS = {
  projects: ["title", "summary", "status", "startDate", "endDate"],
  activities: ["title", "description", "date"],
  events: ["title", "type", "startsAt", "startsAtOccurrence", "endsAt", "endsAtOccurrence", "location", "projectId"],
};

// A new start or end time needs a fresh "which occurrence?" choice.
const LINKED = { startsAt: ["startsAtOccurrence"], endsAt: ["endsAtOccurrence"] };

export default function useOfficerForm(kind, record) {
  const router = useRouter();
  const noun = CONTENT_LABELS[kind];
  const form = useSaveForm({
    fields: FIELDS[kind],
    labels: FIELD_LABELS,
    initial: formValues(kind, record),
    url: `/api/${kind}${record ? `/${record.id}` : ""}`,
    method: record ? "PATCH" : "POST",
    isNew: !record,
    noun,
    linked: kind === "events" ? LINKED : {},
    toBody: (values, changed) => changedPayload(kind, values, changed),
    check: (values, _body, fieldRefs) => validateForm(kind, values, fieldRefs),
    // A 200/201 reply is { project }, { activity } or { event }.
    readSaved: (data) => {
      const row = data?.[noun];
      return row?.id && typeof row.title === "string" ? formValues(kind, row) : null;
    },
    savedText: "Changes saved.",
    // After creating, open the new record's editor (where its photo can be added).
    afterSave: (data) => {
      if (record) return false;
      const editor = `/officer/${kind}?edit=${data[noun].id}#editor`;
      focusFormAfterChange(editor);
      router.replace(editor);
      return true;
    },
  });

  // readOnly, not disabled, while saving: disabling drops keyboard focus.
  function field(name) {
    return {
      name, value: form.values[name], onChange: form.update, error: form.errors[name],
      ref: form.fieldRef(name), readOnly: form.saving,
    };
  }
  return { ...form, field };
}
