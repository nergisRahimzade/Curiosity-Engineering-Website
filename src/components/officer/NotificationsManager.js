// W5D2-FE: The interactive part of /officer/notifications: upcoming events with
// their automatic reminder, and a button to send one by hand
// (POST /api/events/[id]/reminders).
// Frontend 4: one day-before reminder per event (Backend 4), and for an event
// nobody would be emailed about, the reason and a link that fixes it.
"use client";

import Link from "next/link";
import { useState } from "react";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import useOnLeave from "@/components/officer/useOnLeave";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { sendJson } from "@/lib/send-json";

const people = (count) => `${count} ${count === 1 ? "person" : "people"}`;

const linkClass = "font-medium text-accent underline underline-offset-4 hover:text-accent-hover";
const HOUR = 60 * 60 * 1000;

// The badge for each reminder state from officer-notifications.js.
const STATES = {
  sent: { tone: "success", text: (r) => `Sent to ${people(r.sentCount)}` },
  scheduled: { tone: "neutral", text: (r) => `Scheduled for ${people(r.waitingCount)}` },
  missed: { tone: "danger", text: () => "Won't be sent" },
  off: { tone: "neutral", text: () => "Automatic reminders off" },
};

// Vercel starts a daily run at some point within its hour, so say "between".
function runWindow(runAt) {
  const end = new Date(new Date(runAt).getTime() + HOUR);
  return `${formatEventDate(runAt)} between ${formatEventTime(runAt)} and ${formatEventTime(end)}`;
}

// The line before the badge: when the reminder went out or goes out.
function reminderLine(r) {
  if (r.state === "sent" && r.lastSentAt) return `Day-before reminder, sent ${formatEventDate(r.lastSentAt)} at ${formatEventTime(r.lastSentAt)}`;
  if (r.state === "scheduled") return `Day-before reminder, ${runWindow(r.nextRunAt)}`;
  return "Day-before reminder";
}

// A second line when part of the list already has it, or when it's too late.
function reminderNote(r) {
  const have = r.sentCount > 0 ? ` ${people(r.sentCount)} already ${r.sentCount === 1 ? "has" : "have"} it.` : "";
  if (r.state === "scheduled" && have) return `${have.trim()} The rest answered or joined later.`;
  if (r.state === "missed") return `No morning run is left before this event starts, so ${people(r.waitingCount)} won't get it.${have} Use Send reminder to email them now.`;
  return null;
}

// Why nobody would be emailed about an event, and where to fix that.
// The reasons come from nobodyReason() in officer-notifications.js.
function nobodyText(event) {
  switch (event.nobody) {
    case "no_form": return {
      text: "Nobody will be emailed. Reminders go to the people who answer the event's RSVP form, and this event has no form.",
      link: { href: `/officer/rsvp/new?event=${event.id}`, text: "Add an RSVP form" },
    };
    case "no_answers": return {
      text: "Nobody will be emailed yet: nobody has answered this event's RSVP form.",
      link: { href: `/officer/rsvp/${event.rsvpFormId}`, text: "See the RSVP form" },
    };
    case "empty_project": return {
      text: "Nobody will be emailed. A project meeting reminds the people on its project, and nobody is on this one yet.",
      link: { href: "/officer/members", text: "Add people to the project" },
    };
    default: return {
      text: "Nobody will be emailed. A project meeting reminds the people on its project, and this one has no project.",
      link: { href: `/officer/events?edit=${event.id}#editor`, text: "Choose its project" },
    };
  }
}

function Nobody({ event }) {
  const { text, link } = nobodyText(event);
  return (
    <p className="mt-4 max-w-prose text-sm text-muted">
      {text} <Link href={link.href} className={linkClass}>{link.text}</Link>
    </p>
  );
}

function Reminder({ event }) {
  const r = event.reminder;
  const note = reminderNote(r);
  return (
    <div className="mt-4 space-y-2 text-sm">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>{reminderLine(r)}</span>
        <Badge tone={STATES[r.state].tone}>{STATES[r.state].text(r)}</Badge>
      </p>
      {note && <p className="max-w-prose text-muted">{note}</p>}
      {event.manualCount > 0 && <p className="text-muted">Also sent by hand to {people(event.manualCount)}.</p>}
    </div>
  );
}

// What a refused or failed send means for the officer. `sent` only comes with our own 502.
function problemText(status, sent) {
  if (status === 401) return "You're logged out. Log in again, then try again.";
  if (status === 403) return "You no longer have officer access, so nothing was sent.";
  if (status === 404) return "This event no longer exists. Reload the page.";
  if (status === 409) return "This event has already started, so nothing was sent.";
  if (status === 502 && Number.isInteger(sent)) {
    if (sent === 0) return "Sending failed, and no emails were confirmed as sent. Send it again in a few minutes.";
    return `Sending failed after ${people(sent)} got the reminder. Send it again in a few minutes to reach the rest.`;
  }
  // Some emails may have gone out before the failure, so don't promise that none did.
  return "Something went wrong, and some emails may have gone out. Send it again in a few minutes to reach the rest.";
}

// { error, text } for the server's reply. The server skips people who already
// got a manual reminder for this start time, so `sent` can be 0.
function resultMessage({ status, data }) {
  const sent = data?.sent;
  if (status !== 200 || !Number.isInteger(sent)) return { error: true, text: problemText(status, sent) };
  if (sent === 0) return { error: false, text: "Everyone already has this reminder, so nobody new was emailed." };
  return { error: false, text: `Reminder sent to ${people(sent)}.` };
}

export default function NotificationsManager({ events }) {
  const [pending, setPending] = useState(null); // the event waiting for a yes in the dialog
  const [sendingId, setSendingId] = useState(null);
  const [message, setMessage] = useState(null); // { id, error, text }
  useOnLeave(() => { setPending(null); setMessage(null); });

  async function confirm() {
    if (sendingId !== null) return; // one send at a time
    const event = pending;
    setSendingId(event.id);
    const reply = await sendJson(`/api/events/${event.id}/reminders`, "POST");
    setSendingId(null);
    setPending(null);
    setMessage({ id: event.id, ...resultMessage(reply) });
  }

  return (
    <section aria-labelledby="upcoming-heading" className="mt-12">
      <h2 id="upcoming-heading" className="text-xl font-semibold tracking-tight">Upcoming reminders</h2>
      {events.length === 0 ? (
        <>
          <p className="mt-4 text-muted">No upcoming events, so there is nothing to remind anyone about.</p>
          <Button href="/officer/events" variant="secondary" className="mt-6">Manage events</Button>
        </>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {events.map((event) => (
            <li key={event.id} className="py-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 max-w-prose">
                  <h3 className="font-medium break-words">{event.title}</h3>
                  <p className="mt-1 text-sm break-words text-muted">
                    {formatEventDate(event.startsAt)}, {formatEventTime(event.startsAt)} · {event.typeLabel}
                    {event.location ? ` · ${event.location}` : ""}
                  </p>
                </div>
                {event.recipientCount > 0 && <Button
                  variant="secondary"
                  // Many buttons share the same words, so the name says which event.
                  aria-label={`Send reminder for ${event.title}`}
                  // One send at a time, so a result can't land on the wrong event.
                  // This event's own button only ignores clicks: disabling it
                  // would drop keyboard focus when the dialog closes early.
                  disabled={sendingId !== null && sendingId !== event.id}
                  aria-disabled={sendingId === event.id || undefined}
                  onClick={() => { if (sendingId === null) { setMessage(null); setPending(event); } }}
                >
                  Send reminder
                </Button>}
              </div>
              {event.nobody ? <Nobody event={event} /> : <Reminder event={event} />}
              {/* role="status" announces the result without moving focus. */}
              <p role="status" className={`text-sm ${sendingId === event.id ? "text-muted" : message?.error ? "text-danger" : "text-success"}`}>
                {sendingId === event.id
                  ? <span className="mt-3 block">Sending…</span>
                  : message?.id === event.id && <span className="mt-3 block">{message.text}</span>}
              </p>
            </li>
          ))}
        </ul>
      )}

      {/* An email can't be taken back, so a stray tap shouldn't send one to the whole club. */}
      <Modal
        open={pending !== null}
        // Esc or × close it, but can't stop a send that already started. The
        // event's own line keeps saying "Sending…" until it's done.
        onClose={() => setPending(null)}
        title="Send this reminder now?"
        footer={
          <>
            {/* aria-disabled, not disabled: that would drop keyboard focus out of the dialog. */}
            <Button variant="ghost" onClick={() => setPending(null)} aria-disabled={sendingId !== null || undefined}>Cancel</Button>
            <Button onClick={confirm} aria-disabled={sendingId !== null || undefined}>
              {sendingId !== null ? "Sending…" : "Send reminder"}
            </Button>
          </>
        }
      >
        {pending && (
          <>
            <p className="break-words">
              This emails {people(pending.recipientCount)} about <strong className="font-semibold">{pending.title}</strong>, which starts {formatEventDate(pending.startsAt)} at {formatEventTime(pending.startsAt)}.
            </p>
            <p className="mt-3 text-muted">Anyone already sent this reminder by hand is skipped.</p>
          </>
        )}
      </Modal>
    </section>
  );
}
