// W3D4-BE: Public event list for the calendar, and officer-only event creation.
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { getEvents, eventSelect, toEvent } from "@/lib/events";
import { readBody } from "@/lib/project-api";
import {
  createEventSchema, eventListQuerySchema, toEventData, checkEventProject,
  respond, invalidEvent, eventFailure,
} from "@/lib/event-api";

// GET /api/events: anyone, logged in or not. Optional filters:
// ?from=<ISO time>&to=<ISO time>&type=<event type>&limit=<1-200>
export async function GET(request) {
  // Read at request time: events change whenever an officer edits them.
  await connection();
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const query = eventListQuerySchema.safeParse(params);
  if (!query.success) return invalidEvent(query.error.issues);
  try {
    return respond({ events: await getEvents(query.data) });
  } catch (error) { return eventFailure(error); }
}

// POST /api/events: officers only. Body: { title, type, startsAt, endsAt,
// location?, projectId? } → 201 { event }.
export async function POST(request) {
  // Who is asking comes first, so a visitor learns nothing about the body rules.
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const body = await readBody(request, createEventSchema, invalidEvent);
  if (body.response) return body.response;
  try {
    if (body.data.projectId) {
      const problem = await checkEventProject(prisma, body.data.projectId);
      if (problem) return problem;
    }
    const row = await prisma.event.create({ data: toEventData(body.data), select: eventSelect });
    return respond({ event: toEvent(row) }, 201);
  } catch (error) {
    // P2003 = the project was removed between the check and the save.
    if (error?.code === "P2003") return invalidEvent([{ path: ["projectId"], message: "No active project has this ID." }]);
    return eventFailure(error);
  }
}
