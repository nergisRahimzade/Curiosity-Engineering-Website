// W4D5-FE: The RSVP fill form on /rsvp/[formId] (W4D5 plan task: "RSVP fill
// page (member)"). It draws one input per stored question (architecture,
// "Notes": "The RSVP page renders inputs from that list"):
// - "text"   → a text box
// - "choice" → radio buttons in a <fieldset> + <legend> (architecture, accessibility table)
// Saving sends PUT /api/rsvp/[formId]/response. Saving again changes my
// answers; it never adds a second response. "RSVP saved" is announced with
// role="status" without moving focus.
"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import { FormProblem, SaveBar } from "@/components/projects/SaveForm";
import { answerErrors, problemText } from "@/lib/rsvp-forms";
import { answersSchemaFor } from "@/lib/rsvp-validation";
import { sendJson } from "@/lib/send-json";

export default function RsvpFillForm({ form, response }) {
  const router = useRouter();
  const [answers, setAnswers] = useState(() => form.questions.map((_, i) => response?.answers[i] ?? ""));
  const [answered, setAnswered] = useState(Boolean(response));
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  // A ref, not state: it changes at once, so a double click can't send twice.
  const sendingRef = useRef(false);
  const refs = useRef({});
  const problemRef = useRef(null);

  function setAnswer(index, value) {
    setAnswers((list) => list.map((answer, i) => (i === index ? value : answer)));
    if (errors[index]) setErrors((current) => ({ ...current, [index]: undefined }));
    if (notice) setNotice(null);
  }

  // Focus the first question with a problem, or the message above the form.
  function showErrors(fieldErrors) {
    setErrors(fieldErrors);
    const first = form.questions.findIndex((_, i) => fieldErrors[i]);
    if (first === -1) {
      setProblem({ kind: "error", text: fieldErrors.form ?? "Check your answers and try again." });
      requestAnimationFrame(() => problemRef.current?.focus());
      return;
    }
    requestAnimationFrame(() => refs.current[first]?.focus());
  }

  async function submit(event) {
    event.preventDefault();
    if (sendingRef.current) return;
    setProblem(null);
    setNotice(null);

    // The API's own rules, checked first so a missing answer never leaves the browser.
    const checked = answersSchemaFor(form.questions).safeParse({ answers });
    if (!checked.success) return showErrors(answerErrors(checked.error.issues));

    setErrors({});
    sendingRef.current = true;
    setSaving(true);
    const reply = await sendJson(`/api/rsvp/${form.id}/response`, "PUT", { answers });
    sendingRef.current = false;
    setSaving(false);

    if ((reply.status === 200 || reply.status === 201) && reply.data?.response) {
      // Show what the server stored (it trims text and turns blanks into "no answer").
      setAnswers(form.questions.map((_, i) => reply.data.response.answers[i] ?? ""));
      setNotice({ kind: "success", text: answered ? "RSVP saved. Your answers were updated." : "RSVP saved. Thank you!" });
      setAnswered(true);
      // The dashboard's "Answered" badge reads the server again next time.
      router.refresh();
      return;
    }
    if (reply.status === 400 && reply.data?.errors) return showErrors(answerErrors(reply.data.errors));
    setProblem({ kind: reply.status === 401 ? "session" : "error", text: problemText(reply, "your RSVP wasn't saved") });
    requestAnimationFrame(() => problemRef.current?.focus());
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="mt-10 max-w-2xl space-y-8">
      <FormProblem problem={problem} problemRef={problemRef} />
      {answered && !notice && (
        <p className="text-sm text-muted">You&apos;ve answered this form. Change anything below and save again.</p>
      )}
      {form.questions.map((question, index) => (
        question.type === "choice" ? (
          <ChoiceQuestion
            key={index} question={question} index={index} value={answers[index]} error={errors[index]} saving={saving}
            firstRef={(element) => { refs.current[index] = element; }}
            onChange={(value) => setAnswer(index, value)}
          />
        ) : (
          <FormField
            key={index} as="textarea" rows={3} name={`answer-${index + 1}`}
            label={question.label} required={question.required}
            hint={question.required ? undefined : "Optional."}
            value={answers[index]} error={errors[index]} readOnly={saving}
            ref={(element) => { refs.current[index] = element; }}
            onChange={(e) => setAnswer(index, e.target.value)}
          />
        )
      ))}
      <SaveBar label={answered ? "Save changes" : "Send RSVP"} saving={saving} notice={notice} />
    </form>
  );
}

// Pick-one question: radio buttons grouped in a fieldset, so a screen reader
// reads the question with each option.
function ChoiceQuestion({ question, index, value, error, saving, firstRef, onChange }) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  const optionsRef = useRef(null);
  // The "Clear choice" button disappears, so focus goes back to the options.
  function clear() {
    if (saving) return; // the reply would put the old answer back
    onChange("");
    optionsRef.current?.querySelector("input")?.focus();
  }
  return (
    <fieldset aria-describedby={errorId}>
      <legend className="text-sm font-medium">
        {question.label}
        {question.required && <span className="font-normal text-muted"> (required)</span>}
      </legend>
      {error && <p id={errorId} className="mt-1.5 text-sm text-danger">{error}</p>}
      <div ref={optionsRef} className="mt-2 space-y-1">
        {question.options.map((option, i) => (
          <label key={option} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-line/40">
            <input
              type="radio"
              name={`answer-${index + 1}`}
              value={option}
              checked={value === option}
              // Not disabled while saving: that would drop keyboard focus.
              onChange={() => { if (!saving) onChange(option); }}
              aria-disabled={saving || undefined}
              ref={i === 0 ? firstRef : undefined}
              className="size-5 shrink-0 accent-accent"
            />
            <span className="min-w-0 break-words">{option}</span>
          </label>
        ))}
      </div>
      {/* A radio can't be unticked, so an optional question offers a way back to "no answer". */}
      {!question.required && value && (
        <Button size="sm" variant="ghost" className="mt-1" onClick={clear} aria-disabled={saving || undefined} aria-label={`Clear choice: ${question.label}`}>
          Clear choice
        </Button>
      )}
    </fieldset>
  );
}
