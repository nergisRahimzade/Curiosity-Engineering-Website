// W5D1-BE: The reminders job (architecture, "Notifications").
// Backend 4: Vercel Cron calls it once a day (vercel.json, 16:00 UTC = the
// 8 AM hour Pacific in winter, 9 AM in summer). Vercel sends a GET with the
// secret header when CRON_SECRET is set in its settings; POST stays for curl:
//
//   GET or POST /api/cron/reminders
//   Authorization: Bearer <CRON_SECRET>
//
// It sends every day-before reminder that is due and not yet logged.
// No user cookie: the secret is the only way in.
import { createHash, timingSafeEqual } from "node:crypto";
import { findDueReminders, sendReminder } from "@/lib/reminders";

const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Compare hashes, not the strings: timingSafeEqual needs equal lengths, and a
// constant-time compare means the reply time doesn't hint at the secret.
function secretMatches(given, expected) {
  const hash = (value) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(given), hash(expected));
}

// → 200 { sent, reminders: [{ eventId, kind, sent }], failed }
async function runReminders(request) {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    console.error("/api/cron/reminders: CRON_SECRET is missing");
    return json({ error: "Reminders aren't set up." }, 500);
  }
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!given || !secretMatches(given, expected)) return json({ error: "Not allowed." }, 401);

  let due;
  try {
    due = await findDueReminders();
  } catch (error) {
    console.error("/api/cron/reminders failed:", error?.code ?? error?.name);
    return json({ error: "Unable to send reminders. Please try again later." }, 500);
  }

  // One event's failure mustn't stop the others. Only people who were emailed
  // are logged, so the next morning's run tries the rest again (if the event
  // hasn't started by then). An officer can also press Send reminder.
  const reminders = [];
  let failed = 0;
  for (const { event, kind } of due) {
    try {
      const { sent } = await sendReminder(event, kind);
      reminders.push({ eventId: event.id, kind, sent });
    } catch (error) {
      failed++;
      reminders.push({ eventId: event.id, kind, sent: error?.sent ?? 0 });
      console.error(`Reminder for event ${event.id} (${kind}) failed:`, error?.message ?? error?.name);
      // Resend's daily or monthly quota is used up: the rest would fail too.
      if (error?.status === 429) break;
    }
  }
  const sent = reminders.reduce((total, r) => total + r.sent, 0);
  return json({ sent, reminders, failed });
}

// Both methods run the same code, with the same secret check.
export const GET = runReminders;
export const POST = runReminders;
