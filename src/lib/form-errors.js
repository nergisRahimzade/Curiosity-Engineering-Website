// W2D3-FE: Shared helpers for showing Zod errors on form fields. Moved out of
// the register form (W2D2-FE) once the login form needed the same thing.
// Safe in the browser: no secrets, no server-only imports.

// Turn Zod issues ([{ path: ["email"], message }]) into { email: "message" }.
// The browser check and the API's 400 reply both use this shape, so one
// helper reads both. Only the first message per field is kept (one clear
// problem at a time), and issues for fields the form doesn't show are ignored.
export function issuesToErrors(issues = [], fields) {
  const errors = {};
  for (const issue of issues) {
    const field = issue?.path?.[0];
    if (fields.includes(field) && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

// The first field (in page order) that has an error, so focus goes there.
export function firstInvalidField(errors, fields) {
  return fields.find((field) => errors[field]);
}

// W3D5-FE: moved here from components/projects/SaveForm.js (W3D2-FE), unchanged,
// so non-component code can turn Zod issues into field messages too.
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
