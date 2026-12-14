// W4D5-FE: Browser-safe helpers for the RSVP form builder (officer) and fill
// page (member): builder values ↔ the API's question JSON, Zod issues → the
// field they belong to, and the words for a failed save.
// The rules themselves stay in rsvp-validation.js (W4D4-BE/W4D5-BE), shared with the API.
import { pacificInput, pacificInstant } from "@/lib/officer-forms";

// --- Builder values -----------------------------------------------------------------

let nextKey = 0;
// React needs a stable key per question row, so moving or removing one doesn't
// mix up which text box is which. It never leaves the browser.
const newKey = () => `q${(nextKey += 1)}`;

// A question as the builder edits it: options as one text box, one per line.
export function blankQuestion(type = "text") {
  return { key: newKey(), label: "", type, optionsText: type === "choice" ? "Going\nNot going" : "", required: false };
}

export function toBuilderQuestion(question) {
  return {
    key: newKey(),
    label: question.label,
    type: question.type,
    optionsText: question.type === "choice" ? question.options.join("\n") : "",
    required: Boolean(question.required),
  };
}

// The builder's questions → the JSON the API stores. Empty lines are dropped;
// the API trims every option and label again.
export function toApiQuestions(questions) {
  return questions.map(({ label, type, optionsText, required }) => (type === "choice"
    ? { label, type, options: optionsText.split("\n").map((option) => option.trim()).filter(Boolean), required }
    : { label, type, required }));
}

// A stored closing time → the datetime-local box (Pacific) and, in the repeated
// autumn hour, which of the two it was.
export function closesAtInput(iso) {
  return iso ? pacificInput(iso) : { value: "", occurrence: "" };
}

// The datetime-local box → { value: ISO | null } or { error }. Empty = never closes.
export function closesAtValue(value, occurrence) {
  if (!value) return { value: null };
  try { return { value: pacificInstant(value, occurrence) }; }
  catch (error) { return { error: error.message }; }
}

// --- Errors ---------------------------------------------------------------------------

// Zod issues (from the browser check or a 400 reply) → { fieldKey: message }.
// Keys: "eventId", "title", "closesAt", "questions" (the list itself),
// "questions.2.label", "questions.2.options". First message per field wins.
export function builderErrors(issues = []) {
  const errors = {};
  for (const issue of issues) {
    const [field, index, part] = issue.path ?? [];
    let key = field;
    if (field === "questions" && Number.isInteger(index)) key = `questions.${index}.${part === "options" ? "options" : "label"}`;
    if (!key) key = "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

// Zod issues for answers → { index: message }. Problems with the whole list go to "form".
export function answerErrors(issues = []) {
  const errors = {};
  for (const issue of issues) {
    const [field, index] = issue.path ?? [];
    const key = field === "answers" && Number.isInteger(index) ? index : "form";
    if (errors[key] === undefined) errors[key] = issue.message;
  }
  return errors;
}

// What went wrong, in words, for a failed request. `what` finishes the sentence:
// "the form wasn't saved", "your RSVP wasn't saved".
export function problemText({ status, data }, what) {
  if (status === 401) return `Your login has expired, so ${what}. Log in again in another tab, then try again.`;
  if (status === 403) return `You no longer have officer access, so ${what}.`;
  if (status === 404) return `This RSVP form no longer exists, so ${what}.`;
  // 409: the server's own sentence says why (closed form, questions locked, one form per event).
  if (status === 409 || status === 400) return data?.error ? `${data.error}` : `${what[0].toUpperCase()}${what.slice(1)}.`;
  if (status === 0) return `We couldn't reach the server, so ${what}. Check your connection and try again.`;
  return `Something went wrong on our side, so ${what}. Please try again.`;
}
