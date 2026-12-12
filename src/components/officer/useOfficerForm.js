// W3D5-FE: Shared POST/PATCH lifecycle; failed saves keep typed values and focus.
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CONTENT_LABELS, formValues, formPayload, changedPayload, validateForm, fieldErrors } from "@/lib/officer-forms";

export default function useOfficerForm(kind, record) {
  const router = useRouter();
  const [values, setValues] = useState(() => formValues(kind, record));
  const [saved, setSaved] = useState(() => formValues(kind, record));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [problem, setProblem] = useState(null);
  const controls = useRef({});
  const problemRef = useRef(null);
  const sending = useRef(false);
  const visible = useRef(false);
  const [focusRequest, setFocusRequest] = useState(null);
  const handled = useRef(null);
  const noun = CONTENT_LABELS[kind];

  useEffect(() => {
    visible.current = true;
    return () => { visible.current = false; };
  }, []);
  useEffect(() => {
    if (!focusRequest || handled.current === focusRequest) return;
    handled.current = focusRequest;
    const target = focusRequest.field === "problem" ? problemRef.current : controls.current[focusRequest.field];
    target?.focus();
  }, [focusRequest]);

  function focus(field) {
    if (visible.current) setFocusRequest({ field });
  }
  function showErrors(next) {
    setErrors(next);
    focus(Object.keys(next)[0]);
  }
  function fail(kind, text) {
    setProblem({ kind, text });
    focus("problem");
  }
  function update(event) {
    if (sending.current) return;
    const { name, value } = event.target;
    setValues((current) => ({
      ...current, [name]: value,
      // A newly chosen repeated hour needs a fresh choice. Keep a saved
      // occurrence only while its original time remains untouched.
      ...(["startsAt", "endsAt"].includes(name) ? { [`${name}Occurrence`]: "" } : {}),
    }));
    setNotice(null);
    // Changing a time or its occurrence clears the same time-field message.
    const field = name.replace(/Occurrence$/, "");
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (sending.current) return;
    setProblem(null);
    setNotice(null);
    const invalid = validateForm(kind, values, controls.current);
    if (Object.keys(invalid).length) return showErrors(invalid);
    const body = record ? changedPayload(kind, values, saved) : formPayload(kind, values);
    if (!Object.keys(body).length) {
      setErrors({});
      setNotice({ kind: "info", text: "No changes to save." });
      return;
    }
    sending.current = true;
    setSaving(true);
    setErrors({});
    let response;
    let data;
    try {
      response = await fetch(`/api/${kind}${record ? `/${record.id}` : ""}`, {
        method: record ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body), cache: "no-store",
      });
      data = await response.json().catch(() => ({}));
    } catch { response = null; }

    sending.current = false;
    setSaving(false);
    if (!response) return fail("error", "The save couldn't be confirmed. Your text is still here. Check your connection before trying again.");
    if (response.ok) {
      const row = data?.[noun];
      if (!row?.id || typeof row.title !== "string") {
        return fail("error", "The server didn't confirm what was saved. Reload to check before trying again.");
      }
      if (!record) {
        // Lock creation until the edit page arrives: double Enter cannot POST twice.
        sending.current = true;
        setSaving(true);
        setNotice({ kind: "success", text: `${noun === "activity" ? "Activity" : noun === "project" ? "Project" : "Event"} created. Opening the editor…` });
        router.replace(`/officer/${kind}?edit=${row.id}`);
        return;
      }
      const confirmed = formValues(kind, row);
      setValues(confirmed);
      setSaved(confirmed);
      setNotice({ kind: "success", text: "Changes saved." });
      router.refresh();
      return;
    }
    if (response.status === 400) {
      const invalid = fieldErrors(data.errors);
      if (Object.keys(invalid).length) return showErrors(invalid);
      return fail("error", "Check the details and try again. Your changes are still here.");
    }
    if (response.status === 401) return fail("session", "Your login has expired. Your changes are still here. Log in again before saving.");
    if (response.status === 403) return fail("denied", "You no longer have permission to save here. Your changes are still here; ask an officer for help.");
    if (response.status === 404) return fail("missing", `This ${noun} no longer exists or was archived. Copy any changes you need before leaving.`);
    return fail("error", "The save couldn't be confirmed. Your changes are still here. Please try again in a few minutes.");
  }

  function field(name) {
    return {
      name, value: values[name], onChange: update, error: errors[name],
      ref: (element) => { controls.current[name] = element; },
      readOnly: saving,
    };
  }
  return { values, errors, saving, notice, problem, problemRef, handleSubmit, field };
}
