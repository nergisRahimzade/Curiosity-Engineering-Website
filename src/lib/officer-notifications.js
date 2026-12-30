// W5D2-FE: The data behind /officer/notifications. SERVER ONLY (Prisma).
// Frontend 4: one day-before reminder per event (Backend 4) replaces the 30-
// and 5-minute ones, and each event says why nobody would be emailed.
//
// Like officer-meetings.js: ask the database whether this person is an officer
// right now BEFORE reading anything.
import { prisma } from "@/lib/db";
import { emailMode } from "@/lib/email";
import { eventSelect, toEvent } from "@/lib/events";
import { requireOfficer } from "@/lib/permissions";
import { endOfTomorrow, recipientFilter } from "@/lib/reminders";
// The cron schedule is read from vercel.json itself, so this page can't
// disagree with what Vercel actually runs.
import vercelConfig from "../../vercel.json";

const DAY = 24 * 60 * 60 * 1000;

// The hour (UTC) of the daily reminders run, from vercel.json's "0 16 * * *".
// Returns null when there's no schedule (Backend 7 removes it while email has
// no domain), or "unknown" when it isn't one run a day on the hour.
function reminderRunHour() {
  const schedule = vercelConfig.crons?.find((cron) => cron.path === "/api/cron/reminders")?.schedule;
  if (!schedule) return null;
  const match = /^0 (\d{1,2}) \* \* \*$/.exec(schedule);
  return match ? Number(match[1]) : "unknown";
}

// The first daily run, from `now` on, that reminds an event starting at
// `startsAt`, or null if no run is left before it starts. A run reminds every
// event from its own time until the end of tomorrow (findDueReminders in
// reminders.js), so the first run that can is usually the morning before.
function nextRunFor(startsAt, now, hour) {
  // Runs more than three days before can't reach the event; start there.
  const from = new Date(Math.max(now.getTime(), startsAt.getTime() - 3 * DAY));
  let run = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate(), hour);
  if (run < from.getTime()) run += DAY;
  for (; run < startsAt.getTime(); run += DAY) {
    if (endOfTomorrow(new Date(run)) > startsAt) return new Date(run);
  }
  return null;
}

// Whether the automatic reminders run where this page is shown:
// "on" (the live site), "elsewhere" (Vercel runs cron jobs only in
// production, so not on previews or a laptop), "off" (no schedule) or "unknown".
function automaticState(hour) {
  if (hour === null) return "off";
  if (hour === "unknown") return "unknown";
  return process.env.VERCEL_ENV === "production" ? "on" : "elsewhere";
}

// Why an event's reminder reaches nobody, or null when it reaches someone.
// The page turns each reason into a sentence and a link that fixes it.
function nobodyReason(row, recipientCount) {
  if (recipientCount > 0) return null;
  if (row.type === "project_meeting") return row.projectId ? "empty_project" : "no_project";
  return row.rsvpForm ? "no_answers" : "no_form";
}

// Returns { status: 401 | 403 }, or
// { automatic: "on" | "elsewhere" | "off" | "unknown",
//   email: "live" | "dry_run" | "not_set_up",
//   events: [{ ...toEvent(), recipientCount, nobody, rsvpFormId, manualCount,
//              reminder: { state, sentCount, waitingCount, lastSentAt, nextRunAt } }] }
// reminder.state: "sent" (everyone has it), "scheduled" (a run is left before
// the event), "missed" (someone is waiting and no run is left) or "off".
export async function getOfficerNotifications() {
  const auth = await requireOfficer();
  if (auth.response) {
    if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
    throw new Error("Officer permission check failed");
  }

  const now = new Date();
  const hour = reminderRunHour();
  // Only events that haven't started: a reminder is no use after that.
  const rows = await prisma.event.findMany({
    where: { startsAt: { gt: now } },
    select: { ...eventSelect, rsvpForm: { select: { id: true } } },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  });

  const [sends, counts] = await Promise.all([
    // Counts only: the page doesn't need to know who was emailed.
    prisma.notificationLog.groupBy({
      by: ["eventId", "kind", "eventStartsAt"],
      where: { eventId: { in: rows.map((row) => row.id) } },
      _count: true,
      _max: { sentAt: true },
    }),
    Promise.all(rows.map((row) => countPeople(row))),
  ]);
  // The start time is part of the key because a moved event reminds everyone
  // again, so sends about its old time don't count.
  const sendKey = (eventId, kind, startsAt) => `${eventId}:${kind}:${startsAt.getTime()}`;
  const sent = new Map(sends.map((send) => [sendKey(send.eventId, send.kind, send.eventStartsAt), send]));

  const events = rows.map((row, index) => {
    const { recipientCount, waitingCount } = counts[index];
    const dayBefore = sent.get(sendKey(row.id, "day_before", row.startsAt));
    const sentCount = dayBefore?._count ?? 0;
    const nextRunAt = typeof hour === "number" && waitingCount > 0 ? nextRunFor(row.startsAt, now, hour) : null;
    let state;
    if (typeof hour !== "number") state = "off";
    else if (waitingCount === 0) state = "sent";
    else state = nextRunAt ? "scheduled" : "missed";
    return {
      ...toEvent(row),
      recipientCount,
      nobody: nobodyReason(row, recipientCount),
      rsvpFormId: row.rsvpForm?.id ?? null,
      manualCount: sent.get(sendKey(row.id, "manual", row.startsAt))?._count ?? 0,
      reminder: {
        state,
        sentCount,
        waitingCount,
        lastSentAt: dayBefore?._max.sentAt?.toISOString() ?? null,
        nextRunAt: nextRunAt?.toISOString() ?? null,
      },
    };
  });
  return { automatic: automaticState(hour), email: emailMode(), events };
}

// Who this event's reminders go to (the same list the cron job and Send
// reminder use), and how many of them haven't had the day-before one yet.
async function countPeople(row) {
  const where = recipientFilter(row);
  if (!where) return { recipientCount: 0, waitingCount: 0 };
  const reminded = { eventId: row.id, kind: "day_before", eventStartsAt: row.startsAt };
  const [recipientCount, waitingCount] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.count({ where: { ...where, notifications: { none: reminded } } }),
  ]);
  return { recipientCount, waitingCount };
}
