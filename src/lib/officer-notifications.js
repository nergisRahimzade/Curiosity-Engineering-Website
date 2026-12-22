// W5D2-FE: The data behind /officer/notifications. SERVER ONLY (Prisma).
//
// Like officer-meetings.js: ask the database whether this person is an officer
// right now BEFORE reading anything. Everything read here is real. Only the
// manual send is faked for now (sample-notifications.js).
import { prisma } from "@/lib/db";
import { eventSelect, toEvent } from "@/lib/events";
import { requireOfficer } from "@/lib/permissions";

// The plan's two automatic reminders. The keys are the NotificationKind enum
// in schema.prisma, so they match the rows in notification_log.
const REMINDERS = [
  { kind: "thirty_minutes", minutes: 30 },
  { kind: "five_minutes", minutes: 5 },
];

// Returns { status: 401 | 403 }, or
// { memberCount, events: [{ ...toEvent(), reminders: [{ kind, minutes, dueAt, sentCount, state }] }] }.
// state: "sent" (someone got it), "scheduled" (not due yet) or "missed" (due, but nobody got it).
export async function getOfficerNotifications() {
  const auth = await requireOfficer();
  if (auth.response) {
    if ([401, 403].includes(auth.response.status)) return { status: auth.response.status };
    throw new Error("Officer permission check failed");
  }

  const now = new Date();
  const [rows, memberCount] = await Promise.all([
    // Only events that haven't started: a reminder is no use after that.
    prisma.event.findMany({
      where: { startsAt: { gt: now } },
      select: eventSelect,
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    }),
    // The plan sends reminders "to everyone", so everyone with an account.
    prisma.user.count(),
  ]);

  // Counts only: the page doesn't need to know who was emailed.
  const sends = await prisma.notificationLog.groupBy({
    by: ["eventId", "kind"],
    where: { eventId: { in: rows.map((row) => row.id) } },
    _count: true,
  });
  const sentCounts = new Map(sends.map((send) => [`${send.eventId}:${send.kind}`, send._count]));

  const events = rows.map((row) => ({
    ...toEvent(row),
    reminders: REMINDERS.map(({ kind, minutes }) => {
      const dueAt = new Date(row.startsAt.getTime() - minutes * 60_000);
      const sentCount = sentCounts.get(`${row.id}:${kind}`) ?? 0;
      const state = sentCount > 0 ? "sent" : dueAt > now ? "scheduled" : "missed";
      return { kind, minutes, dueAt: dueAt.toISOString(), sentCount, state };
    }),
  }));
  return { memberCount, events };
}
