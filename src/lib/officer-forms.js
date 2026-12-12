// W3D5-FE: Browser-safe form values, validation and changed-field payloads.
import { Temporal } from "temporal-polyfill";
import { createProjectSchema, projectDatesSchema } from "@/lib/project-api";
import { activitySchema } from "@/lib/activity-validation";
import { createEventSchema } from "@/lib/event-api";
import { CALENDAR_TIME_ZONE } from "@/lib/calendar";
import { issuesToFieldErrors } from "@/lib/form-errors";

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
  // "18:00", not "18:00:00": with seconds in the value, the browser's time box
  // adds seconds (and milliseconds) boxes that officers would have to tab through.
  const wholeMinute = plain.second === 0 && plain.millisecond === 0 && plain.microsecond === 0 && plain.nanosecond === 0;
  return {
    value: plain.toString(wholeMinute ? { smallestUnit: "minute" } : undefined),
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
    ...eventFieldsExceptTimes(values),
    startsAt: pacificInstant(values.startsAt, values.startsAtOccurrence),
    endsAt: pacificInstant(values.endsAt, values.endsAtOccurrence),
  };
}

function eventFieldsExceptTimes(values) {
  return {
    title: values.title, type: values.type,
    location: values.location.trim() || null,
    projectId: values.projectId === "" ? null : Number(values.projectId),
  };
}

// The JSON for a save: only the fields in `changed` (useSaveForm passes every
// field for a new record). An event time also counts as changed when only its
// repeated-hour choice changed. Comparing the form's own strings means merely
// opening an event never rounds its saved timestamp or resends it.
export function changedPayload(kind, values, changed) {
  let full;
  try { full = formPayload(kind, values); }
  // An unfinished time can't be converted yet; validateForm reports it.
  catch { full = { ...values }; }
  const keys = Object.keys(full).filter((key) => changed.includes(key) || changed.includes(`${key}Occurrence`));
  return Object.fromEntries(keys.map((key) => [key, full[key]]));
}

// Browser-side check before saving. The first message found for a field
// wins: a half-typed date or an impossible Pacific time is more useful than
// the schema's general "enter a valid date".
export function validateForm(kind, values, controls = {}) {
  const errors = {};
  for (const field of Object.keys(values)) {
    if (controls[field]?.validity?.badInput) errors[field] = `Finish typing ${FIELD_LABELS[field]?.toLowerCase()}.`;
  }
  let body;
  if (kind === "events") {
    // A time that can't be converted gets its own message, and the other
    // fields are still checked, so an empty form lists every missing field.
    body = eventFieldsExceptTimes(values);
    for (const field of ["startsAt", "endsAt"]) {
      try { body[field] = pacificInstant(values[field], values[`${field}Occurrence`]); }
      catch (error) { errors[field] ??= error.message; }
    }
  } else body = formPayload(kind, values);
  const schema = { projects: createProjectSchema, activities: activitySchema, events: createEventSchema }[kind];
  const issues = [...(schema.safeParse(body).error?.issues ?? [])];
  if (kind === "projects") issues.push(...(projectDatesSchema.safeParse(body).error?.issues ?? []));
  return { ...issuesToFieldErrors(issues, FIELD_LABELS), ...errors };
}
