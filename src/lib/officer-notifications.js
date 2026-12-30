// W5D2-FE: The data behind /officer/notifications. SERVER ONLY (Prisma).
//
// Like officer-meetings.js: ask the database whether this person is an officer
// right now BEFORE reading anything.
import { prisma } from "@/lib/db";
import { eventSelect, toEvent } from "@/lib/events";
import { requireOfficer } from "@/lib/permissions";
import { countRecipients } from "@/lib/reminders";

// The plan's two automatic reminders. The keys are the NotificationKind enum
// in schema.prisma, so they match the rows in notification_log.
const REMINDERS = [
  { kind: "thirty_minutes", minutes: 30 },
  { kind: "five_minutes", minutes: 5 },
];

// Returns { status: 401 | 403 }, or
// { events: [{ ...toEvent(), recipientCount, reminders: [{ kind, minutes, dueAt, sentCount, state }] }] }.
// state: "sent" (someone got it), "scheduled" (not due yet) or "missed" (due, but nobody got it).
export async function getOfficerNotifications() {
  const auth = await requireOfficer();
  if (auth.response) {
    if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
    throw new Error("Officer permission check failed");
  }

  const now = new Date();
  // Only events that haven't started: a reminder is no use after that.
  const rows = await prisma.event.findMany({
    where: { startsAt: { gt: now } },
    select: eventSelect,
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  });

  const [sends, recipientCounts] = await Promise.all([
    // Counts only: the page doesn't need to know who was emailed.
    prisma.notificationLog.groupBy({
      by: ["eventId", "kind", "eventStartsAt"],
      where: { eventId: { in: rows.map((row) => row.id) } },
      _count: true,
    }),
    Promise.all(rows.map((row) => countRecipients(row))),
  ]);
  // The start time is part of the key because a moved event reminds everyone
  // again, so sends about its old time don't count.
  const sendKey = (eventId, kind, startsAt) => `${eventId}:${kind}:${startsAt.getTime()}`;
  const sentCounts = new Map(sends.map((send) => [sendKey(send.eventId, send.kind, send.eventStartsAt), send._count]));

  const events = rows.map((row, index) => ({
    ...toEvent(row),
    recipientCount: recipientCounts[index],
    reminders: REMINDERS.map(({ kind, minutes }) => {
      const dueAt = new Date(row.startsAt.getTime() - minutes * 60_000);
      const sentCount = sentCounts.get(sendKey(row.id, kind, row.startsAt)) ?? 0;
      const state = sentCount > 0 ? "sent" : dueAt > now ? "scheduled" : "missed";
      return { kind, minutes, dueAt: dueAt.toISOString(), sentCount, state };
    }),
  }));
  return { events };
}
