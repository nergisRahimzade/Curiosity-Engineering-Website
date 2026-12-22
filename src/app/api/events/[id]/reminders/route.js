// W5D1-BE: An officer's "Send reminder" on /officer/notifications.
// POST /api/events/[id]/reminders, no body → 200 { sent }.
//
// Kind "manual": each person gets it at most once per start time, so pressing
// it again (e.g. after a failure) only emails the people who were missed, and
// `sent` is 0 when everyone already has it. 409 once the event has started.
import { prisma } from "@/lib/db";
import { requireOfficer } from "@/lib/permissions";
import { parseProjectId as parseId } from "@/lib/projects";
import { badEventId, eventFailure, eventNotFound, respond } from "@/lib/event-api";
import { EmailError } from "@/lib/email";
import { reminderEventSelect, sendReminder } from "@/lib/reminders";

export async function POST(request, { params }) {
  // requireOfficer reads the role from the database, not the token.
  const auth = await requireOfficer();
  if (auth.response) return auth.response;
  const id = parseId((await params).id);
  if (!id) return badEventId();

  try {
    const event = await prisma.event.findUnique({ where: { id }, select: reminderEventSelect });
    if (!event) return eventNotFound();
    // A reminder is no use once the event has begun.
    if (event.startsAt <= new Date()) {
      return respond({ error: "This event has already started, so no reminder was sent." }, 409);
    }
    return respond(await sendReminder(event, "manual"));
  } catch (error) {
    // A database problem is ours (500); a refused or failed send is Resend's (502).
    if (!(error instanceof EmailError)) return eventFailure(error);
    console.error(`Manual reminder for event ${id} failed:`, error.message);
    // `sent` tells the officer how many got it before the failure; pressing
    // again reaches only the rest.
    return respond({ error: "Some or all reminders couldn't be sent. Try again in a few minutes.", sent: error.sent ?? 0 }, 502);
  }
}
