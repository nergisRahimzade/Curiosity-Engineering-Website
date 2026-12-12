// W3D4-FE: Pacific dates shared by the calendar grid, list and Home.
// This file is safe in the browser: no database or server-only imports.
import { Temporal } from "temporal-polyfill";

export const CALENDAR_TIME_ZONE = "America/Los_Angeles";

export function pacificMonth(moment) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CALENDAR_TIME_ZONE, year: "numeric", month: "2-digit",
  }).formatToParts(new Date(moment));
  const value = (name) => parts.find((part) => part.type === name).value;
  return `${value("year")}-${value("month")}-01`;
}

export function shiftMonth(month, amount) {
  return Temporal.PlainDate.from(month).add({ months: amount }).toString();
}

// Midnight's UTC offset changes with daylight saving time. Let the time-zone
// database find it; adding a fixed number of hours or days would be wrong.
export function monthBounds(month) {
  const start = Temporal.PlainDate.from(month);
  const toInstant = (date) => date.toZonedDateTime(CALENDAR_TIME_ZONE).toInstant().toString();
  return { from: toInstant(start), to: toInstant(start.add({ months: 1 })) };
}

export function eventsInMonth(events, month, type = "") {
  const { from, to } = monthBounds(month);
  return events.filter((event) =>
    (!type || event.type === type) &&
    new Date(event.startsAt) < new Date(to) && new Date(event.endsAt) > new Date(from),
  );
}

export function formatMonth(month) {
  return new Date(`${month}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long", year: "numeric", timeZone: CALENDAR_TIME_ZONE,
  });
}

export function formatEventDate(moment) {
  return new Date(moment).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric", year: "numeric",
    timeZone: CALENDAR_TIME_ZONE,
  });
}

export function formatEventTime(moment) {
  return new Date(moment).toLocaleTimeString("en-US", {
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
    timeZone: CALENDAR_TIME_ZONE,
  });
}
