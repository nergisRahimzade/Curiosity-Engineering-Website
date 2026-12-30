// W4D5-FE: The RSVP form builder on /officer/rsvp/new and /officer/rsvp/[formId].
// Officers pick the event (new forms only), write the title, an optional
// closing time and the questions. Saves go to the W4D4-BE API (POST /api/rsvp,
// PATCH and DELETE /api/rsvp/[formId]), which checks the officer role again.
//
// It follows useSaveForm's behaviour (W3D2-FE) but keeps its own state,
// because the questions are a list, not one text box per field:
// - The same Zod rules as the API run first, so mistakes show at once.
// - An edit sends only what changed, so it never overwrites another officer's
//   change to a field you didn't touch.
// - One request at a time; typed values stay after any failure.
// - Questions lock once anyone has answered (the API refuses with 409), so
//   they're shown read-only then.
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import Modal from "@/components/Modal";
import { FormProblem, SaveBar } from "@/components/projects/SaveForm";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { isRepeatedPacificTime } from "@/lib/officer-forms";
import {
  blankQuestion, builderErrors, closesAtInput, closesAtValue, problemText, toApiQuestions, toBuilderQuestion,
} from "@/lib/rsvp-forms";
import { createFormSchema, QUESTION_TYPE_LABELS, updateFormSchema } from "@/lib/rsvp-validation";
import { sendJson } from "@/lib/send-json";

const when = (moment) => `${formatEventDate(moment)}, ${formatEventTime(moment)}`;
const sameTime = (a, b) => (a && b ? new Date(a).getTime() === new Date(b).getTime() : a === b);
const savedQuestions = (questions) => JSON.stringify(toApiQuestions(questions.map(toBuilderQuestion)));

// form: the saved form (edit), or null (new). events: the events a new form can use.
// initialEventId: the event to start on (Frontend 4, from ?event=), or "".
export default function RsvpFormBuilder({ form = null, events = [], initialEventId = "" }) {
  const router = useRouter();
  const isNew = !form;
  const locked = !isNew && form.responseCount > 0;
  const closes = closesAtInput(form?.closesAt);

  const [eventId, setEventId] = useState(initialEventId);
  const [title, setTitle] = useState(form?.title ?? "");
  const [closesAt, setClosesAt] = useState(closes.value);
  const [occurrence, setOccurrence] = useState(closes.occurrence);
  const [questions, setQuestions] = useState(() =>
    form ? form.questions.map(toBuilderQuestion) : [{ ...blankQuestion("choice"), label: "Will you attend?", required: true }]);
  // What the server last confirmed. "Changed" means different from these.
  const [saved, setSaved] = useState(() => ({
    title: form?.title ?? "", closesAt: form?.closesAt ?? null, questions: form ? savedQuestions(form.questions) : "",
  }));

  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  // A ref, not state: it changes at once, so a double click can't send twice.
  const sendingRef = useRef(false);
  const formRef = useRef(null);
  const problemRef = useRef(null);

  // After React draws the change, move focus (to an error, a new question…).
  // Focus targets carry data-field="…", looked up only here, at event time.
  // W6D1-FE: questions use the same names as their errors ("questions.0.label").
  // They used question.key before, but the server and the browser count keys
  // separately, so on a saved form the names never matched and focus didn't move.
  function focusLater(key) {
    requestAnimationFrame(() => {
      const target = key === "problem" ? problemRef.current : formRef.current?.querySelector(`[data-field="${key}"]`);
      target?.focus();
    });
  }

  function clearError(key) {
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
    if (notice) setNotice(null);
  }

  // --- Question list --------------------------------------------------------------

  function updateQuestion(index, changes, errorKey) {
    setQuestions((list) => list.map((question, i) => (i === index ? { ...question, ...changes } : question)));
    clearError(`questions.${index}.${errorKey}`);
  }

  function addQuestion() {
    setQuestions((list) => [...list, blankQuestion()]);
    clearError("questions");
    focusLater(`questions.${questions.length}.label`);
  }

  function moveQuestion(index, step) {
    const target = index + step;
    if (target < 0 || target >= questions.length) return;
    setQuestions((list) => {
      const copy = [...list];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    // Errors are stored by position, so they'd point at the wrong question now.
    setErrors({});
    setNotice({ kind: "info", text: `Question moved to position ${target + 1}.` });
    focusLater(`questions.${target}.label`);
  }

  function removeQuestion(index) {
    setQuestions((list) => list.filter((_, i) => i !== index));
    setErrors({});
    setNotice({ kind: "info", text: `Question ${index + 1} removed.` });
    focusLater("add-question");
  }

  // --- Saving -----------------------------------------------------------------------

  // The fields in page order, so focus goes to the first wrong one.
  function firstError(fieldErrors) {
    const order = ["eventId", "title", "closesAt", "questions",
      ...questions.flatMap((_, i) => [`questions.${i}.label`, `questions.${i}.options`])];
    return order.find((key) => fieldErrors[key]);
  }

  function showErrors(fieldErrors) {
    setErrors(fieldErrors);
    const first = firstError(fieldErrors);
    if (first) focusLater(first);
    else if (fieldErrors.form) { setProblem({ kind: "error", text: fieldErrors.form }); focusLater("problem"); }
  }

  // Builds the body and checks it in the browser. Returns { body } or { errors }, or {} for "nothing changed".
  function prepare() {
    const closing = closesAtValue(closesAt, occurrence);
    const apiQuestions = toApiQuestions(questions);
    const fieldErrors = {};
    let body;
    if (isNew) {
      body = { eventId: Number(eventId), title, questions: apiQuestions, closesAt: closing.value ?? null };
      Object.assign(fieldErrors, builderErrors(createFormSchema.safeParse(body).error?.issues));
      // Plainer words than Zod's "too small" for an event that wasn't picked.
      if (!eventId) fieldErrors.eventId = "Choose the event this form is for.";
    } else {
      body = {};
      if (title !== saved.title) body.title = title;
      if (!closing.error && !sameTime(closing.value, saved.closesAt)) body.closesAt = closing.value;
      if (!locked && JSON.stringify(apiQuestions) !== saved.questions) body.questions = apiQuestions;
      if (!closing.error && Object.keys(body).length === 0) return {};
      if (Object.keys(body).length) Object.assign(fieldErrors, builderErrors(updateFormSchema.safeParse(body).error?.issues));
    }
    if (closing.error) fieldErrors.closesAt = closing.error;
    return Object.values(fieldErrors).some(Boolean) ? { errors: fieldErrors } : { body };
  }

  async function submit(event) {
    event.preventDefault();
    if (sendingRef.current) return;
    setProblem(null);
    setNotice(null);

    const prepared = prepare();
    if (prepared.errors) return showErrors(prepared.errors);
    if (!prepared.body) {
      setErrors({});
      setNotice({ kind: "info", text: "No changes to save." });
      return;
    }

    setErrors({});
    sendingRef.current = true;
    setSaving(true);
    const reply = await sendJson(isNew ? "/api/rsvp" : `/api/rsvp/${form.id}`, isNew ? "POST" : "PATCH", prepared.body);

    if (reply.status === 201 && reply.data?.form && isNew) {
      // Stay locked while the new form's page loads, so Enter can't create a second one.
      router.push(`/officer/rsvp/${reply.data.form.id}?created=1`);
      return;
    }
    sendingRef.current = false;
    setSaving(false);

    if (reply.status === 200 && reply.data?.form) {
      const confirmed = reply.data.form;
      // The API trims spaces: show what it stored.
      setTitle(confirmed.title);
      setSaved({ title: confirmed.title, closesAt: confirmed.closesAt, questions: savedQuestions(confirmed.questions) });
      setNotice({ kind: "success", text: "Form saved." });
      router.refresh();
      return;
    }
    if (reply.status === 400 && reply.data?.errors) {
      const fieldErrors = builderErrors(reply.data.errors);
      if (firstError(fieldErrors)) return showErrors(fieldErrors);
    }
    setProblem({ kind: reply.status === 401 ? "session" : "error", text: problemText(reply, "the form wasn't saved") });
    focusLater("problem");
  }

  async function remove() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSaving(true);
    setDeleteError("");
    const reply = await sendJson(`/api/rsvp/${form.id}`, "DELETE");
    if (reply.status === 204) {
      router.push("/officer/rsvp?deleted=1");
      return;
    }
    sendingRef.current = false;
    setSaving(false);
    setDeleteError(problemText(reply, "the form wasn't deleted"));
  }

  // --- Page -------------------------------------------------------------------------

  if (isNew && events.length === 0) {
    return (
      <div className="mt-8 max-w-prose">
        <p className="text-muted">
          Every upcoming event already has an RSVP form. Add an event first, then come back to make its form.
        </p>
        <Button href="/officer/events" variant="secondary" className="mt-6">Manage events</Button>
      </div>
    );
  }

  return (
    <form ref={formRef} method="post" noValidate onSubmit={submit} className="mt-8 max-w-2xl space-y-8">
      <FormProblem problem={problem} problemRef={problemRef} />

      {isNew && (
        <FormField
          as="select" label="Event" name="eventId" required
          hint="Upcoming events without a form. An event can have one RSVP form."
          value={eventId} error={errors.eventId} data-field="eventId" disabled={saving}
          onChange={(e) => { setEventId(e.target.value); clearError("eventId"); }}
        >
          <option value="">Choose an event</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title} · {when(ev.startsAt)}{ev.projectTitle ? ` · ${ev.projectTitle}` : ""}
            </option>
          ))}
        </FormField>
      )}

      <FormField
        label="Form title" name="title" required hint="Members see this at the top of the form."
        value={title} error={errors.title} data-field="title" readOnly={saving}
        onChange={(e) => { setTitle(e.target.value); clearError("title"); }}
      />

      <div className="space-y-3">
        <FormField
          label="Closes at" name="closesAt" type="datetime-local"
          hint="Optional. Pacific time. After this, members can read their answers but not change them. Leave empty to keep the form open."
          value={closesAt} error={errors.closesAt} data-field="closesAt" readOnly={saving}
          onChange={(e) => { setClosesAt(e.target.value); setOccurrence(""); clearError("closesAt"); }}
        />
        {isRepeatedPacificTime(closesAt) && (
          <FormField
            as="select" label="Closing time occurrence" name="closesAtOccurrence" disabled={saving}
            hint="This hour happens twice when Pacific clocks move back. Choose which time you mean."
            value={occurrence} onChange={(e) => { setOccurrence(e.target.value); clearError("closesAt"); }}
          >
            <option value="">Choose if this hour repeats</option>
            <option value="earlier">First occurrence (daylight time, PDT)</option>
            <option value="later">Second occurrence (standard time, PST)</option>
          </FormField>
        )}
      </div>

      <section aria-labelledby="questions-heading">
        <h2 id="questions-heading" className="text-xl font-semibold tracking-tight">Questions</h2>
        {locked ? (
          <LockedQuestions questions={form.questions} count={form.responseCount} />
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">
              Members answer in this order. Once someone answers, the questions can&apos;t change.
            </p>
            {errors.questions && (
              <p data-field="questions" tabIndex={-1} className="mt-3 text-sm text-danger">{errors.questions}</p>
            )}
            <ol className="mt-6 space-y-6">
              {questions.map((question, index) => (
                <li key={question.key}>
                  <QuestionEditor
                    question={question} index={index} total={questions.length} errors={errors} saving={saving}
                    onChange={(changes, errorKey) => updateQuestion(index, changes, errorKey)}
                    onMove={(step) => moveQuestion(index, step)}
                    onRemove={() => removeQuestion(index)}
                  />
                </li>
              ))}
            </ol>
            <Button data-field="add-question" variant="secondary" className="mt-6" onClick={addQuestion} aria-disabled={saving || undefined}>
              Add question
            </Button>
          </>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <SaveBar label={isNew ? "Create form" : "Save form"} saving={saving} notice={notice} />
        {!isNew && form.responseCount === 0 && (
          <Button variant="ghost" onClick={() => { setDeleteError(""); setConfirming(true); }}>Delete form</Button>
        )}
      </div>

      {!isNew && (
        <Modal
          open={confirming}
          onClose={() => setConfirming(false)}
          title="Delete this RSVP form?"
          footer={<>
            <Button variant="ghost" onClick={() => setConfirming(false)} aria-disabled={saving || undefined}>Cancel</Button>
            <Button onClick={remove} aria-disabled={saving || undefined}>{saving ? "Deleting…" : "Delete form"}</Button>
          </>}
        >
          <p>Nobody has answered it yet. The event stays on the calendar. This can&apos;t be undone.</p>
          {deleteError && <p role="alert" className="mt-3 text-danger">{deleteError}</p>}
        </Modal>
      )}
    </form>
  );
}

function QuestionEditor({ question, index, total, errors, saving, onChange, onMove, onRemove }) {
  const n = index + 1;
  return (
    <fieldset className="rounded-lg border border-line p-4">
      <legend className="px-1 text-sm font-semibold">Question {n}</legend>
      <div className="space-y-4">
        <FormField
          label="Question" name={`question-${n}`} required
          value={question.label} error={errors[`questions.${index}.label`]} data-field={`questions.${index}.label`} readOnly={saving}
          onChange={(e) => onChange({ label: e.target.value }, "label")}
        />
        <FormField
          as="select" label="Answer type" name={`question-${n}-type`} value={question.type} disabled={saving}
          onChange={(e) => onChange({
            type: e.target.value,
            // Offer a starting pair of options the first time it becomes a choice.
            optionsText: e.target.value === "choice" && !question.optionsText ? "Going\nNot going" : question.optionsText,
          }, "options")}
        >
          {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </FormField>
        {question.type === "choice" && (
          <FormField
            as="textarea" rows={4} label="Options" name={`question-${n}-options`} required
            hint="One option per line, 2 to 20. Members pick exactly one."
            value={question.optionsText} error={errors[`questions.${index}.options`]} data-field={`questions.${index}.options`} readOnly={saving}
            onChange={(e) => onChange({ optionsText: e.target.value }, "options")}
          />
        )}
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox" checked={question.required}
            // Not disabled while saving: Enter here saves the form, and focus would be lost.
            aria-disabled={saving || undefined}
            onChange={(e) => { if (!saving) onChange({ required: e.target.checked }, "label"); }}
            className="size-5 shrink-0 accent-accent"
          />
          Members must answer this question
        </label>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" disabled={index === 0 || saving} onClick={() => onMove(-1)} aria-label={`Move up: question ${n}`}>
            Move up
          </Button>
          <Button size="sm" variant="ghost" disabled={index === total - 1 || saving} onClick={() => onMove(1)} aria-label={`Move down: question ${n}`}>
            Move down
          </Button>
          <Button size="sm" variant="ghost" disabled={total === 1 || saving} onClick={onRemove} aria-label={`Remove question ${n}`}>
            Remove
          </Button>
        </div>
      </div>
    </fieldset>
  );
}

function LockedQuestions({ questions, count }) {
  return (
    <>
      <p className="mt-2 text-sm text-muted">
        {count === 1 ? "1 person has" : `${count} people have`} answered, so the questions can&apos;t change:
        answers are stored in question order. You can still change the title and closing time.
      </p>
      <ol className="mt-4 list-decimal space-y-3 pl-6">
        {questions.map((question, index) => (
          <li key={index} className="break-words">
            <span className="font-medium">{question.label}</span>
            {question.required && <span className="text-muted"> (required)</span>}
            <span className="block text-sm text-muted">
              {question.type === "choice" ? `Pick one: ${question.options.join(" / ")}` : QUESTION_TYPE_LABELS.text}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
