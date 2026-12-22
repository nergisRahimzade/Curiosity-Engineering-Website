// W3D4-BE: Public event reads for the calendar, the Home page and the events API.
//
// Server components can call getEvents() directly, like getPublicProjects():
//
//   import { getEvents } from "@/lib/events";
//   const upcoming = await getEvents({ from: new Date(), limit: 3 });
//
// Validation and API responses live in event-api.js, so this file has no Zod.
import { connection } from "next/server";
import { prisma, databaseUrlMissing } from "@/lib/db";
import { EVENT_TYPE_LABELS } from "@/lib/event-types";

// The plan's four event types (the EventType enum in schema.prisma), with the
// text label pages show. The calendar must name each type in words, not only
// by colour (architecture, "Calendar"), so the label comes from one place.
// W3D5-FE: Existing server callers keep these exports; forms use event-types.
export { EVENT_TYPE_LABELS, EVENT_TYPES } from "@/lib/event-types";

// The columns an event read may load. The linked project's isPublic/archived
// flags are loaded only so toEvent() can decide whether to show its title;
// they never leave the server.
export const eventSelect = {
  id: true,
  title: true,
  type: true,
  startsAt: true,
  endsAt: true,
  location: true,
  projectId: true,
  project: { select: { id: true, title: true, isPublic: true, archived: true } },
};

// Every event response goes through toEvent(), so the API and server pages
// get the same shape. Times are ISO strings in UTC ("2027-01-13T02:00:00.000Z");
// pages turn them into Pacific time when they display them.
export function toEvent(row) {
  const project = row.project;
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    typeLabel: EVENT_TYPE_LABELS[row.type] ?? row.type,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    location: row.location,
    projectId: row.projectId,
    // A private or archived project's title stays hidden, like on /projects.
    project: project && project.isPublic && !project.archived
      ? { id: project.id, title: project.title }
      : null,
  };
}

// Events for the calendar, soonest first. Every filter is optional:
// - from: only events still running at or after this moment (ends at/after it),
//   so an event that already started but hasn't ended is still listed.
// - to: only events that start before this moment.
// - type: one of EVENT_TYPES.
// - limit: at most this many events (the Home page wants the next 3).
// from/to may be Date objects or ISO strings. The API route validates them first.
export async function getEvents({ from, to, type, limit } = {}) {
  await connection();
  if (databaseUrlMissing("getEvents")) throw new Error("Database unavailable");
  const where = {};
  if (type) where.type = type;
  if (from) where.endsAt = { gte: new Date(from) };
  if (to) where.startsAt = { lt: new Date(to) };
  const rows = await prisma.event.findMany({
    where,
    select: eventSelect,
    // id breaks ties, so two events at the same time always come in the same order.
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    take: limit,
  });
  return rows.map(toEvent);
}

// One event, or null when there is no event with this id ("not found" is an
// explicit result, never made-up data).
export async function getEvent(id) {
  await connection();
  if (databaseUrlMissing("getEvent")) throw new Error("Database unavailable");
  const row = await prisma.event.findUnique({ where: { id }, select: eventSelect });
  return row ? toEvent(row) : null;
}

// W6D4-FE: Split events at "now" for the officer lists. Pass them soonest first.
// Upcoming stays that way and includes an event that is still running; past comes
// back most recent first.
export function splitByNow(events) {
  const now = Date.now();
  const isPast = (event) => new Date(event.endsAt).getTime() < now;
  return { upcoming: events.filter((event) => !isPast(event)), past: events.filter(isPast).reverse() };
}
