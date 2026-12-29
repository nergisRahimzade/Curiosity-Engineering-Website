// W5D1-BE: Event reminders: who gets them, the email itself, and sending each
// one once. SERVER ONLY. Used by POST /api/cron/reminders (automatic) and
// POST /api/events/[id]/reminders (an officer's manual send).
//
// Rules (Nergis, Dec 21, 2026):
//   - Project meetings → that project's people. Every other event → everyone
//     with an account (architecture: "notifications to everyone about a
//     meeting, conference or project").
//   - Moved event → reminded again; the email opens with a bold "New time".
//   - Manual send → kind "manual", at most once per person per start time, so
//     a retry only emails the people who were missed.
//   - Email first, log second: a rare second email beats never getting one.
import { prisma } from "@/lib/db";
import { MAX_BATCH, sendEmailBatch } from "@/lib/email";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { site } from "@/lib/site";

const MINUTE = 60_000;

// What a reminder needs to know about an event.
export const reminderEventSelect = {
  id: true, title: true, type: true, startsAt: true, location: true, projectId: true,
};

// Prisma `where` for the people who get this event's reminders, or null for
// nobody (a project meeting with no project attached).
export function recipientFilter(event) {
  if (event.type !== "project_meeting") return {};
  return event.projectId ? { memberships: { some: { projectId: event.projectId } } } : null;
}

// How many people this event's reminders go to (for the officer page's counts).
export async function countRecipients(event) {
  const where = recipientFilter(event);
  return where ? prisma.user.count({ where }) : 0;
}

// The automatic reminders due right now. The timer runs every minute:
//   - starts in 5–30 minutes → the 30-minute reminder;
//   - starts in 0–5 minutes  → the 5-minute reminder.
// A late run still sends (late beats never); the log stops repeats.
export async function findDueReminders(now = new Date()) {
  const events = await prisma.event.findMany({
    where: { startsAt: { gt: now, lte: new Date(now.getTime() + 30 * MINUTE) } },
    select: reminderEventSelect,
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  });
  const fiveMinutesFromNow = now.getTime() + 5 * MINUTE;
  return events.map((event) => ({
    event,
    kind: event.startsAt.getTime() <= fiveMinutesFromNow ? "five_minutes" : "thirty_minutes",
  }));
}

// Send one kind of reminder for one event to everyone who hasn't had it for
// this start time yet. Returns { sent }. If something fails it throws, with
// `.sent` on the error (how many went out before that).
export async function sendReminder(event, kind) {
  const where = recipientFilter(event);
  if (!where) return { sent: 0 };
  const reminder = { eventId: event.id, kind, eventStartsAt: event.startsAt };
  const people = await prisma.user.findMany({
    where: { ...where, notifications: { none: reminder } },
    select: { id: true, name: true, email: true },
    orderBy: { id: "asc" },
  });
  if (people.length === 0) return { sent: 0 };

  const earlier = await earlierStartTimes(event, people.map((p) => p.id));
  let sent = 0;
  try {
    for (let i = 0; i < people.length; i += MAX_BATCH) {
      const chunk = people.slice(i, i + MAX_BATCH);
      await sendEmailBatch(chunk.map((person) => reminderEmail(event, kind, person, earlier.get(person.id))));
      sent += chunk.length;
      // Log each batch as soon as it's out, so a later failure can't repeat it.
      // Two runs at once can both get here: Resend drops an identical batch,
      // and skipDuplicates keeps the log to one row per person.
      await prisma.notificationLog.createMany({
        data: chunk.map((person) => ({ ...reminder, userId: person.id })),
        skipDuplicates: true,
      });
    }
  } catch (error) {
    error.sent = sent;
    throw error;
  }
  return { sent };
}

// For people who were reminded about an EARLIER start time of this event:
// userId → that old time (the most recent one), so the email can say it moved.
async function earlierStartTimes(event, userIds) {
  const rows = await prisma.notificationLog.findMany({
    where: { eventId: event.id, userId: { in: userIds }, eventStartsAt: { not: event.startsAt } },
    select: { userId: true, eventStartsAt: true },
    orderBy: { sentAt: "desc" },
  });
  const earlier = new Map();
  for (const row of rows) if (!earlier.has(row.userId)) earlier.set(row.userId, row.eventStartsAt);
  return earlier;
}

// --- The email -------------------------------------------------------------

const when = (moment) => `${formatEventDate(moment)} at ${formatEventTime(moment)}`;

// Titles and names come from users, so they must not be able to add HTML.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const LEAD = {
  thirty_minutes: "starts in about 30 minutes",
  five_minutes: "starts in about 5 minutes",
  manual: "is coming up",
};

// { to, subject, text, html } for one person. previousStartsAt is set when
// they were reminded about an older time: then the email opens with a bold
// "New time" box, so the change is hard to miss.
export function reminderEmail(event, kind, person, previousStartsAt = null) {
  const title = event.title.length > 120 ? `${event.title.slice(0, 117)}…` : event.title;
  const newTime = when(event.startsAt);
  const subject = previousStartsAt ? `NEW TIME: ${title} is now ${newTime}` : `Reminder: ${title}, ${newTime}`;
  const why = event.type === "project_meeting"
    ? "You get this because you're on this project."
    : `You get this because you have an account with the ${site.name}.`;

  const textLines = [
    ...(previousStartsAt ? [`*** NEW TIME: ${newTime} ***`, `(It was ${when(previousStartsAt)}.)`, ""] : []),
    `Hi ${person.name},`,
    "",
    `${event.title} ${LEAD[kind]}.`,
    `When: ${newTime}`,
    ...(event.location ? [`Where: ${event.location}`] : []),
    "",
    why,
  ];

  const h = escapeHtml;
  const changedBox = previousStartsAt
    ? `<p style="margin:0 0 8px;padding:14px 16px;border-left:6px solid #b91c1c;background:#fef2f2;color:#7f1d1d;font-size:22px;font-weight:800;">New time: ${h(newTime)}</p>`
      + `<p style="margin:0 0 20px;color:#7f1d1d;font-weight:700;">It was <s>${h(when(previousStartsAt))}</s>.</p>`
    : "";
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#111827;">`
    + changedBox
    + `<p>Hi ${h(person.name)},</p>`
    + `<p><strong>${h(event.title)}</strong> ${LEAD[kind]}.</p>`
    + `<p>When: <strong>${h(newTime)}</strong>${event.location ? `<br>Where: ${h(event.location)}` : ""}</p>`
    + `<p style="color:#4b5563;font-size:13px;">${h(why)}</p></div>`;

  return { to: person.email, subject, text: textLines.join("\n"), html };
}
