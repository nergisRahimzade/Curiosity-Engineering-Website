// W3D5-FE: Browser-safe form values, validation and changed-field payloads.
import { Temporal } from "temporal-polyfill";
import { createProjectSchema, projectDatesSchema } from "@/lib/project-api";
import { activitySchema } from "@/lib/activity-validation";
import { createEventSchema } from "@/lib/event-api";
import { CALENDAR_TIME_ZONE } from "@/lib/calendar";

export const CONTENT_LABELS = { projects: "project", activities: "activity", events: "event" };
export const CONTENT_ARTICLES = { projects: "a project", activities: "an activity", events: "an event" };
export const FIELD_LABELS = {
  title: "Title", summary: "Summary", status: "Status", startDate: "Start date",
  endDate: "End date", description: "Description", date: "Date", type: "Event type",
  startsAt: "Start time", endsAt: "End time", location: "Location", projectId: "Project",
};

// Keep seconds and milliseconds when editing an existing instant. In a repeated
// autumn hour, remember which occurrence was actually saved.
export function pacificInput(iso) {
  const zoned = Temporal.Instant.from(iso).toZonedDateTimeISO(CALENDAR_TIME_ZONE);
  const plain = zoned.toPlainDateTime();
  const earlier = plain.toZonedDateTime(CALENDAR_TIME_ZONE, { disambiguation: "earlier" });
  return {
    value: plain.toString(),
    occurrence: isRepeatedPacificTime(plain.toString())
      ? (zoned.epochNanoseconds === earlier.epochNanoseconds ? "earlier" : "later") : "",
  };
}

export function isRepeatedPacificTime(value) {
  try {
    const plain = Temporal.PlainDateTime.from(value);
    const earlier = plain.toZonedDateTime(CALENDAR_TIME_ZONE, { disambiguation: "earlier" });
    const later = plain.toZonedDateTime(CALENDAR_TIME_ZONE, { disambiguation: "later" });
    return earlier.toPlainDateTime().equals(plain) && later.toPlainDateTime().equals(plain)
      && earlier.epochNanoseconds !== later.epochNanoseconds;
  } catch { return false; }
}

export function pacificInstant(value, occurrence = "") {
  let plain;
  try { plain = Temporal.PlainDateTime.from(value); }
  catch { throw new Error("Enter a complete date and time."); }
  const earlier = plain.toZonedDateTime(CALENDAR_TIME_ZONE, { disambiguation: "earlier" });
  const later = plain.toZonedDateTime(CALENDAR_TIME_ZONE, { disambiguation: "later" });
  // Spring skips an hour. Never silently move the officer's chosen time.
  if (!earlier.toPlainDateTime().equals(plain) || !later.toPlainDateTime().equals(plain)) {
    throw new Error("This Pacific time does not exist because clocks move forward. Choose another time.");
  }
  if (earlier.epochNanoseconds !== later.epochNanoseconds && !["earlier", "later"].includes(occurrence)) {
    throw new Error("This Pacific time happens twice. Choose the first or second occurrence below.");
  }
  return (occurrence === "later" ? later : earlier).toInstant().toString();
}

export function formValues(kind, record = {}) {
  const title = record.title ?? "";
  if (kind === "projects") return {
    title, summary: record.summary ?? "", status: record.status ?? "",
    startDate: record.startDate?.slice(0, 10) ?? "", endDate: record.endDate?.slice(0, 10) ?? "",
  };
  if (kind === "activities") return { title, description: record.description ?? "", date: record.date ?? "" };
  const start = record.startsAt ? pacificInput(record.startsAt) : { value: "", occurrence: "" };
  const end = record.endsAt ? pacificInput(record.endsAt) : { value: "", occurrence: "" };
  return {
    title, type: record.type ?? "general_meeting", startsAt: start.value, endsAt: end.value,
    startsAtOccurrence: start.occurrence, endsAtOccurrence: end.occurrence,
    location: record.location ?? "", projectId: record.projectId == null ? "" : String(record.projectId),
  };
}

export function formPayload(kind, values) {
  if (kind === "projects") return {
    ...values, startDate: values.startDate || null, endDate: values.endDate || null,
  };
  if (kind === "activities") return { ...values };
  return {
    title: values.title, type: values.type,
    startsAt: pacificInstant(values.startsAt, values.startsAtOccurrence),
    endsAt: pacificInstant(values.endsAt, values.endsAtOccurrence),
    location: values.location.trim() || null,
    projectId: values.projectId === "" ? null : Number(values.projectId),
  };
}

// Compare normalized values: merely opening an event must never round its
// timestamp or resend it along with an unrelated title edit.
export function changedPayload(kind, values, saved) {
  const next = formPayload(kind, values);
  const previous = formPayload(kind, saved);
  return Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== previous[key]));
}

function issueMessage(issue, label) {
  if (issue.code === "too_small") return `${label} is required.`;
  if (issue.code === "too_big") return `${label} can be at most ${issue.maximum.toLocaleString("en-US")} characters.`;
  if (issue.code === "invalid_format") return `Enter a valid ${label.toLowerCase()}.`;
  return issue.code === "custom" ? issue.message : `Choose a valid ${label.toLowerCase()}.`;
}

export function fieldErrors(issues = []) {
  const errors = {};
  for (const issue of issues) {
    const field = issue.path?.[0];
    if (FIELD_LABELS[field] && !errors[field]) errors[field] = issueMessage(issue, FIELD_LABELS[field]);
  }
  return errors;
}

export function validateForm(kind, values, controls = {}) {
  const errors = {};
  for (const field of Object.keys(values)) {
    if (controls[field]?.validity?.badInput) errors[field] = `Finish typing ${FIELD_LABELS[field]?.toLowerCase()}.`;
  }
  if (kind === "events") {
    for (const field of ["startsAt", "endsAt"]) {
      try { pacificInstant(values[field], values[`${field}Occurrence`]); }
      catch (error) { errors[field] = error.message; }
    }
    if (Object.keys(errors).length) return errors;
  }
  const body = formPayload(kind, values);
  const schema = { projects: createProjectSchema, activities: activitySchema, events: createEventSchema }[kind];
  const check = schema.safeParse(body);
  if (!check.success) Object.assign(errors, fieldErrors(check.error.issues));
  if (kind === "projects") {
    const dates = projectDatesSchema.safeParse(body);
    if (!dates.success) Object.assign(errors, fieldErrors(dates.error.issues));
  }
  return errors;
}
