"use client";

// W3D2-FE: Saving logic shared by the two forms on /projects/[id]/overview
// (public info and private overview) and, since W3D5-FE, the officer add/edit
// forms (through useOfficerForm). It follows the login form (W2D3-FE),
// so every form on the site behaves the same for keyboard and screen reader
// users:
// - Fields are checked in the browser first, with the same rules as the API.
// - Only changed fields are sent (a PATCH), so a save never overwrites
//   someone else's edit to a field you didn't touch.
// - One request at a time: a second click or Enter while saving does nothing.
// - Typed values are kept after any failure, so "Try again" is just "Save" again.
// - After a save, router.refresh() re-reads the page's server data.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import { firstInvalidField, issuesToFieldErrors } from "@/lib/form-errors";

const NO_NETWORK =
  "We couldn't reach the server, so nothing was saved. Your changes are still here. Check your connection and try again.";
const SERVER_ERROR =
  "Something went wrong on our side, so nothing was saved. Your changes are still here. Please try again.";
const NO_REPLY =
  "The server didn't confirm the save. Reload the page to check what was saved.";
// W3D5-FE: the officer forms pass their own noun ("activity", "event").
const denied = (noun) =>
  `You no longer have permission to edit this ${noun}, so nothing was saved. Ask an officer if you think this is a mistake.`;
const missing = (noun) => `This ${noun} no longer exists or was archived, so nothing was saved.`;
const SESSION_ENDED =
  "Your login has expired, so nothing was saved. Copy anything you need first: leaving this page loses unsaved changes.";

// W3D5-FE: describeIssue and issuesToFieldErrors moved to lib/form-errors.js,
// so browser-safe libraries (officer-forms.js) can use them too. Re-exported
// here so existing imports keep working.
export { describeIssue, issuesToFieldErrors } from "@/lib/form-errors";

// fields:    field names in page order (focus goes to the first wrong one)
// labels:    { field: "Label" }, for error messages
// initial:   starting values (strings)
// url:       the API route to PATCH
// toBody(values, changedFields, fieldRefs) → the JSON to send
// check(values, body, fieldRefs) → { field: message } for browser-side problems
// readSaved(data) → the saved values from a 200 reply, or null
// savedText: what the status line says after a save
// W3D5-FE additions for the officer add/edit forms (all optional):
// method:     "POST" to create a record (default "PATCH")
// isNew:      true for a create form: every field counts as changed
// noun:       what the record is called in failure messages (default "project")
// linked:     { field: [other fields to reset when it changes] }
// afterSave(data, confirmed) → true when it navigates away (e.g. to the new
//             record's editor); the form then stays locked so Enter can't send twice
export function useSaveForm({
  fields, labels, initial, url, toBody, check, readSaved, savedText,
  method = "PATCH", isNew = false, noun = "project", linked = {}, afterSave,
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  // The values the server last confirmed. "Changed" means different from these.
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  // Calm news for the status line: { kind: "success" | "info", text }.
  const [notice, setNotice] = useState(null);
  // A failure above the form: { kind, text, status? }. W4D4-FE uses the optional
  // HTTP status to distinguish a rejected request from an unconfirmed write.
  const [problem, setProblem] = useState(null);
  const [focusRequest, setFocusRequest] = useState(null);

  // A ref, not state: it changes at once, so a double click can't send twice.
  const sendingRef = useRef(false);
  const fieldRefs = useRef({});
  const problemRef = useRef(null);
  // Next keeps a page alive but hidden after you navigate away
  // (cacheComponents). A reply that lands then mustn't pull focus.
  const visibleRef = useRef(false);
  const handledFocusRef = useRef(0);

  useEffect(() => {
    visibleRef.current = true;
    return () => {
      visibleRef.current = false;
    };
  }, []);

  // Runs after React has drawn the message or error, so it exists to focus.
  useEffect(() => {
    if (!focusRequest || focusRequest.count === handledFocusRef.current) return;
    handledFocusRef.current = focusRequest.count;
    const target =
      focusRequest.target === "problem" ? problemRef.current : fieldRefs.current[focusRequest.target];
    target?.focus();
  }, [focusRequest]);

  function moveFocusTo(target) {
    if (!visibleRef.current) return;
    setFocusRequest((current) => ({ target, count: (current?.count ?? 0) + 1 }));
  }

  // Pass as ref={fieldRef("title")} so focus can reach each field.
  function fieldRef(name) {
    return (element) => {
      fieldRefs.current[name] = element;
    };
  }

  function update(event) {
    const { name, value } = event.target;
    // A linked field (an event time's "which occurrence?" choice) only makes
    // sense for the value it was picked for, so it resets too.
    const reset = Object.fromEntries((linked[name] ?? []).map((other) => [other, ""]));
    setValues((current) => ({ ...current, ...reset, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    // "Saved" stops being true once something is typed again.
    if (notice) setNotice(null);
  }

  function showFieldErrors(fieldErrors) {
    setErrors(fieldErrors);
    moveFocusTo(firstInvalidField(fieldErrors, fields));
  }

  // Focus moves to the message, which is how screen readers hear it
  // (no role="alert" as well, which would read it twice).
  function showProblem(kind, text, status) {
    setProblem({ kind, text, status });
    moveFocusTo("problem");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (sendingRef.current) return;

    setProblem(null);
    setNotice(null);

    // A new record sends everything, so an empty form shows "required" messages.
    const changed = isNew ? fields : fields.filter((field) => values[field] !== saved[field]);
    if (changed.length === 0) {
      setErrors({});
      setNotice({ kind: "info", text: "No changes to save." });
      return;
    }

    // 1. Browser check: instant messages, no wasted request. The API checks
    //    everything again; this is only a convenience.
    const body = toBody(values, changed, fieldRefs.current);
    const browserErrors = check(values, body, fieldRefs.current);
    if (firstInvalidField(browserErrors, fields)) {
      showFieldErrors(browserErrors);
      return;
    }

    setErrors({});
    sendingRef.current = true;
    setSaving(true);

    // 2. Send it. The API reads the login cookie and checks the role itself.
    let response;
    let data = {};
    try {
      response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      // An HTML error page from the host isn't JSON: treat it as no details.
      data = await response.json().catch(() => ({}));
    } catch {
      response = null;
    }
    sendingRef.current = false;
    setSaving(false);

    // 3. Show what happened. Values stay in the fields in every failure case.
    if (!response) return showProblem("error", NO_NETWORK);

    if (response.ok) {
      const confirmed = readSaved(data);
      if (!confirmed) return showProblem("error", NO_REPLY);
      if (afterSave?.(data, confirmed)) {
        // Navigating to another page: stay locked until it arrives.
        sendingRef.current = true;
        setSaving(true);
        return;
      }
      // The API trims spaces and turns empty text into null; show what it stored.
      setSaved(confirmed);
      setValues(confirmed);
      setNotice({ kind: "success", text: savedText });
      router.refresh();
      return;
    }

    if (response.status === 400) {
      const fieldErrors = issuesToFieldErrors(data.errors, labels);
      if (firstInvalidField(fieldErrors, fields)) return showFieldErrors(fieldErrors);
      return showProblem("error", data.error ?? SERVER_ERROR, response.status);
    }
    if (response.status === 401) return showProblem("session", SESSION_ENDED);
    if (response.status === 403) return showProblem("denied", denied(noun));
    if (response.status === 404) return showProblem("missing", missing(noun));
    return showProblem("error", SERVER_ERROR, response.status);
  }

  return {
    values,
    errors,
    saving,
    notice,
    problem,
    problemRef,
    fieldRef,
    update,
    handleSubmit,
  };
}

// The failure message above a form. A login link is offered when the session
// ended; it opens in a new tab so the unsaved text on this page survives.
// W3D3-FE: retryVerb lets the photo uploader say "upload" instead of "save".
export function FormProblem({ problem, problemRef, retryVerb = "save" }) {
  if (!problem) return null;
  return (
    <div
      ref={problemRef}
      tabIndex={-1}
      className="rounded-md border border-danger bg-danger/5 px-4 py-3 text-sm text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <p>{problem.text}</p>
      {problem.kind === "session" && (
        <p className="mt-2">
          <Link
            href="/login"
            target="_blank"
            rel="noopener"
            className="font-medium underline underline-offset-4 hover:text-foreground"
          >
            Log in again<span className="sr-only"> (opens in new tab)</span>
          </Link>
          , then come back to this tab and {retryVerb}.
        </p>
      )}
    </div>
  );
}

// The Save button and the status line beside it. The button keeps its label
// while saving so a focused button isn't re-announced; aria-disabled only
// greys it out, and the hook's sendingRef is what blocks a second request.
export function SaveBar({ label, saving, notice }) {
  const text = saving ? "Saving…" : notice?.text ?? "";
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button type="submit" aria-disabled={saving || undefined}>
        {label}
      </Button>
      <p
        role="status"
        className={`text-sm ${notice?.kind === "success" && !saving ? "font-medium text-success" : "text-muted"}`}
      >
        {text}
      </p>
    </div>
  );
}
