"use client";

// W3D2-FE: Saving logic shared by the two forms on /projects/[id]/overview
// (public info and private overview). It follows the login form (W2D3-FE),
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
import { firstInvalidField } from "@/lib/form-errors";

const NO_NETWORK =
  "We couldn't reach the server, so nothing was saved. Your changes are still here. Check your connection and try again.";
const SERVER_ERROR =
  "Something went wrong on our side, so nothing was saved. Your changes are still here. Please try again.";
const NO_REPLY =
  "The server didn't confirm the save. Reload the page to check what was saved.";
const DENIED =
  "You no longer have permission to edit this project, so nothing was saved. Ask an officer if you think this is a mistake.";
const MISSING =
  "This project no longer exists or was archived, so nothing was saved.";
const SESSION_ENDED =
  "Your login has expired, so nothing was saved. Copy anything you need first: leaving this page loses unsaved changes.";

// Turns one Zod issue (from the browser check or the API's 400 reply) into a
// sentence that names the field. Zod's own wording ("Too small: expected
// string to have >=1 characters") is too technical for the page.
export function describeIssue(issue, label) {
  switch (issue?.code) {
    case "too_small":
      return `${label} is required.`;
    case "too_big":
      return `${label} can be at most ${Number(issue.maximum).toLocaleString("en-US")} characters.`;
    case "invalid_format":
      return `Enter ${label.toLowerCase()} as a full date.`;
    case "invalid_type":
      return `${label} has a value we can't save.`;
    default:
      // Custom rules (like "End date must be on or after start date.")
      // already have a readable message.
      return issue?.message || `Check ${label.toLowerCase()}.`;
  }
}

// [{ path: ["title"], code, … }] → { title: "Title is required." }.
// First message per field only; issues for other fields are ignored.
export function issuesToFieldErrors(issues = [], labels) {
  const errors = {};
  for (const issue of issues) {
    const field = issue?.path?.[0];
    if (labels[field] && !errors[field]) errors[field] = describeIssue(issue, labels[field]);
  }
  return errors;
}

// fields:    field names in page order (focus goes to the first wrong one)
// labels:    { field: "Label" }, for error messages
// initial:   starting values (strings)
// url:       the API route to PATCH
// toBody(values, changedFields, fieldRefs) → the JSON to send
// check(values, body, fieldRefs) → { field: message } for browser-side problems
// readSaved(data) → the saved values from a 200 reply, or null
// savedText: what the status line says after a save
export function useSaveForm({ fields, labels, initial, url, toBody, check, readSaved, savedText }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  // The values the server last confirmed. "Changed" means different from these.
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  // Calm news for the status line: { kind: "success" | "info", text }.
  const [notice, setNotice] = useState(null);
  // A failure above the form: { kind: "session" | "denied" | "missing" | "error", text }.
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
    setValues((current) => ({ ...current, [name]: value }));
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
  function showProblem(kind, text) {
    setProblem({ kind, text });
    moveFocusTo("problem");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (sendingRef.current) return;

    setProblem(null);
    setNotice(null);

    const changed = fields.filter((field) => values[field] !== saved[field]);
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
        method: "PATCH",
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
      return showProblem("error", data.error ?? SERVER_ERROR);
    }
    if (response.status === 401) return showProblem("session", SESSION_ENDED);
    if (response.status === 403) return showProblem("denied", DENIED);
    if (response.status === 404) return showProblem("missing", MISSING);
    return showProblem("error", SERVER_ERROR);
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
