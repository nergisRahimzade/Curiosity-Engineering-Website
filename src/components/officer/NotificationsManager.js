// W5D2-FE: The interactive part of /officer/notifications: upcoming events with
// their two automatic reminders, and a button to send one by hand.
//
// sendReminder() comes from sample-notifications.js for now, so nothing is really sent.
"use client";

import { useState } from "react";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Modal from "@/components/Modal";
import { formatEventDate, formatEventTime } from "@/lib/calendar";
import { sendReminder } from "@/lib/sample-notifications";

const people = (count) => `${count} ${count === 1 ? "person" : "people"}`;

// The badge for each reminder state from officer-notifications.js.
const STATES = {
  sent: { tone: "success", text: (reminder) => `Sent to ${people(reminder.sentCount)}` },
  scheduled: { tone: "neutral", text: () => "Scheduled" },
  missed: { tone: "danger", text: () => "Not sent" },
};

// What a refused send means for the officer.
function problemText(status) {
  if (status === 401) return "You're logged out. Log in again, then try again.";
  if (status === 403) return "You no longer have officer access, so nothing was sent.";
  if (status === 404) return "This event no longer exists. Reload the page.";
  if (status === 409) return "This event has already started, so nothing was sent.";
  // Some emails may have gone out before the failure, so don't promise that none did.
  return "Something went wrong while sending. Reload the page before trying again.";
}

export default function NotificationsManager({ events, memberCount }) {
  const [pending, setPending] = useState(null); // the event waiting for a yes in the dialog
  const [sendingId, setSendingId] = useState(null);
  const [message, setMessage] = useState(null); // { id, error, text }

  async function confirm() {
    const event = pending;
    setSendingId(event.id);
    let status = 0; // 0 = the server couldn't be reached
    try {
      status = (await sendReminder({ eventId: event.id, startsAt: event.startsAt })).status;
    } catch {
      // Keep 0: problemText() has a message for it.
    }
    setSendingId(null);
    setPending(null);
    setMessage(status === 200
      ? { id: event.id, error: false, text: "Practice run finished. No email was sent." }
      : { id: event.id, error: true, text: problemText(status) });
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
                <Button
                  variant="secondary"
                  // Many buttons share the same words, so the name says which event.
                  aria-label={`Send reminder for ${event.title}`}
                  // One send at a time, so a result can't land on the wrong event.
                  disabled={sendingId !== null}
                  onClick={() => { setMessage(null); setPending(event); }}
                >
                  Send reminder
                </Button>
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {event.reminders.map((reminder) => (
                  <li key={reminder.kind} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>{reminder.minutes} minutes before, at {formatEventTime(reminder.dueAt)}</span>
                    <Badge tone={STATES[reminder.state].tone}>{STATES[reminder.state].text(reminder)}</Badge>
                  </li>
                ))}
              </ul>
              {/* role="status" announces the result without moving focus. */}
              <p role="status" className={`text-sm ${message?.error ? "text-danger" : "text-success"}`}>
                {message?.id === event.id && <span className="mt-3 block">{message.text}</span>}
              </p>
            </li>
          ))}
        </ul>
      )}

      {/* An email can't be taken back, so a stray tap shouldn't send one to the whole club. */}
      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Send this reminder now?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)} disabled={sendingId !== null}>Cancel</Button>
            <Button onClick={confirm} disabled={sendingId !== null}>
              {sendingId !== null ? "Sending…" : "Send reminder"}
            </Button>
          </>
        }
      >
        {pending && (
          <>
            <p className="break-words">
              This would email {people(memberCount)} with a club account about <strong className="font-semibold">{pending.title}</strong>, which starts {formatEventDate(pending.startsAt)} at {formatEventTime(pending.startsAt)}.
            </p>
            <p className="mt-3 text-muted">Sending isn&apos;t connected yet, so this is a practice run.</p>
          </>
        )}
      </Modal>
    </section>
  );
}
